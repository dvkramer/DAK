"""Regression tests for the version-independent DAK preset mutation guard."""

from pathlib import Path
import tempfile
import unittest

from slider_overlay import guard_preset_effort, picker_selection_accessor

SOURCE = """pub(in super::super) fn set_effort(s: &mut dyn PresetOps, variant: String, apply_now: bool) {
    let info = active_row(s).and_then(|row| {
        if !row.model.effort_levels().any(|v| v == variant) {
            return None;
        }
        Some((row.id, row.kind, row.preset))
    });
    let Some((id, kind, cur)) = info else { return };
}
"""


class PresetEffortGuardTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def write(self, path, source):
        file = self.root / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(source, encoding="utf-8")
        return file

    def test_shared_setter_guarded_without_keyboard_code(self):
        file = self.write("actions/ops.rs", SOURCE)
        keyboard = self.write("keys.rs", "fn handle_keyboard() {}\n")
        guard_preset_effort(self.root)
        actual = file.read_text()
        self.assertIn("if crate::dak_free::is_router_id(row.model.provider(), row.model.id())", actual)
        self.assertIn("if !row.model.effort_levels().any(|v| v == variant)", actual)
        self.assertLess(actual.index("is_router_id"), actual.index("effort_levels"))
        self.assertEqual(keyboard.read_text(), "fn handle_keyboard() {}\n")

    def test_moved_and_reformatted_setter_with_renamed_row(self):
        source = SOURCE.replace("row.", "selected.").replace("|row|", "| selected |")
        source = source.replace("active_row(s).and_then", "active_row ( s )\n      . and_then")
        source = source.replace("    let info", "    // Check the active preset first\n\tlet result")
        file = self.write("refactored/mutation.rs", source)
        guard_preset_effort(self.root)
        self.assertIn("is_router_id(selected.model.provider(), selected.model.id())", file.read_text())

    def test_ambiguous_setter_fails_closed_without_patching_either(self):
        a = self.write("a.rs", SOURCE)
        b = self.write("refactor/b.rs", SOURCE)
        with self.assertRaisesRegex(RuntimeError, "found 2"):
            guard_preset_effort(self.root)
        self.assertEqual(a.read_text(), SOURCE)
        self.assertEqual(b.read_text(), SOURCE)

    def test_changed_contract_fails_closed(self):
        file = self.write("actions.rs", "fn set_effort(s: &mut S) { other_action(s); }")
        with self.assertRaisesRegex(RuntimeError, "found 0"):
            guard_preset_effort(self.root)
        self.assertNotIn("dak_free", file.read_text())

    def test_unrelated_function_ignored(self):
        file = self.write("unrelated.rs", SOURCE.replace("set_effort", "unrelated_action"))
        with self.assertRaisesRegex(RuntimeError, "found 0"):
            guard_preset_effort(self.root)
        self.assertNotIn("dak_free", file.read_text())


class PickerSelectionContractTest(unittest.TestCase):
    @staticmethod
    def host(method):
        return f"""
        pub(super) trait HostOps: 'static {{
            fn pickers(&self) -> &Pickers;
            fn {method}(&self) -> Selection;
        }}
        impl<S: PickerHost> HostOps for S {{
            fn {method}(&self) -> Selection {{ <S as PickerHost>::{method}(self) }}
        }}
        """

    def test_legacy_host(self):
        self.assertEqual(picker_selection_accessor(self.host("selection")), "selection")

    def test_targeted_host_ignores_routed_page_selection(self):
        src = self.host("picker_selection") + """
        pub trait PickerHost {{
            fn selection(&self) -> Selection {{ todo!() }}
            fn picker_selection(&self) -> Selection {{ self.selection() }}
        }}
        """
        self.assertEqual(picker_selection_accessor(src), "picker_selection")

    def test_missing_delegation_fails_closed(self):
        src = self.host("picker_selection").replace(
            "<S as PickerHost>::picker_selection(self)", "self.other_method()"
        )
        with self.assertRaisesRegex(RuntimeError, "no longer delegates"):
            picker_selection_accessor(src)

    def test_ambiguous_host_fails_closed(self):
        src = self.host("selection").replace(
            "fn selection(&self) -> Selection;",
            "fn selection(&self) -> Selection; fn picker_selection(&self) -> Selection;",
        )
        with self.assertRaisesRegex(RuntimeError, "Ambiguous"):
            picker_selection_accessor(src)


if __name__ == "__main__":
    unittest.main()
