#[cfg(test)]
mod dak_response_footer {
    use super::{build_reply_meta, turn_footer_facts};
    use opencode_kit::model::{Transcript, parse_wire_page, preview};
    use serde_json::json;

    #[test]
    fn dak_response_footer_uses_actual_reply_model_and_total_elapsed_seconds() {
        let selected = json!({
            "id": "dak-free", "providerID": "dak-free", "variant": "t4-high"
        });
        let page = json!({"data": [
            {"id": "msg_dak_footer_prompt", "type": "user", "text": "A synthetic fixture",
                "time": {"created": 1_000}},
            {"id": "msg_dak_footer_first", "type": "assistant", "model": selected,
                "native": {"dakResponseModel": "gemini-4-hydrogen"},
                "time": {"created": 2_000, "completed": 54_000}, "content": []}
        ]});
        let page = parse_wire_page(page.to_string().as_bytes()).expect("wire transcript");
        let session = "ses_dak_footer";
        let mut transcript = Transcript::new(session.to_owned(), page.messages);
        let reply = "msg_dak_footer_reply";
        assert!(transcript.apply("session.step.started", &json!({
            "sessionID": session, "assistantMessageID": reply, "model": selected,
            "started": 54_100, "agent": "build"
        }), 54_100));
        assert!(transcript.apply("session.text.ended", &json!({
            "sessionID": session, "assistantMessageID": reply,
            "ordinal": 0, "text": "A completed reply"
        }), 73_800));
        assert!(transcript.apply("session.step.ended", &json!({
            "sessionID": session, "assistantMessageID": reply, "finish": "stop",
            "eventCreated": 74_000, "native": {"dakResponseModel": "gemini-3.5-flash-lite"}
        }), 74_000));

        // Startup previews and live events must agree. A narrow layout also
        // keeps the actual response model visible for DAK Free.
        let cached = preview::decode(&preview::encode(&transcript.messages)).expect("startup preview");
        let restored = Transcript::new(session.to_owned(), cached);
        let old_narrow = crate::style::narrow();
        crate::style::set_narrow(true);
        for transcript in [&transcript, &restored] {
            let reply_index = transcript.messages.iter().position(|m| m.id() == reply).unwrap();
            let mut facts = turn_footer_facts(transcript, reply_index);
            assert!(facts.dak_free);
            assert_eq!(facts.dak_response_model, Some("gemini-3.5-flash-lite"));
            assert_eq!(facts.dak_models, vec!["gemini-4-hydrogen", "gemini-3.5-flash-lite"]);
            assert_eq!(facts.duration, Some((74_000, 73)));

            // Bypass the sent-time tooltip: this is a pure footer label test.
            facts.duration = Some((0, 73));
            let labels = build_reply_meta(&facts, None, None);
            assert_eq!(labels.len(), 2);
            assert_eq!(labels[0].0, "Gemini 3.5 Flash-Lite");
            assert!(labels[0].2.as_deref().unwrap().contains("gemini-4-hydrogen"));
            assert!(labels[1].0.contains("73"));
        }
        crate::style::set_narrow(old_narrow);
    }
}
