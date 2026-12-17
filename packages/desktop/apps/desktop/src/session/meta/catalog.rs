//! Row lookup and family costs for a large session catalog.

pub use dak_runtime::catalog::*;

pub(crate) static CATALOG: dak_kernel::Slot<Catalog> = dak_kernel::Slot::new();
