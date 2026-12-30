// Phaser 3.90's ParseXML declaration references the legacy IE fallback.
// Modern DOM typings omit it. Keep the fallback opaque to callers.
type ActiveXObject = { readonly ActiveXObject: unique symbol };
