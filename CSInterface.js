/**
 * Minimal CSInterface client library for Adobe CEP Extensions.
 * Bridges JavaScript running in CEF panel to ExtendScript running in Host (After Effects).
 */
function CSInterface() {
    this.evalScript = function(script, callback) {
        if (window.__adobe_cep__) {
            window.__adobe_cep__.evalScript(script, callback || function() {});
        } else {
            console.warn("Adobe CEP environment not found. Executing mock callback. Script:\n", script);
            if (callback) {
                callback("EVAL_MOCK_SUCCESS");
            }
        }
    };

    this.getSystemPath = function(pathType) {
        if (window.__adobe_cep__) {
            return window.__adobe_cep__.getSystemPath(pathType);
        }
        return "";
    };
}

// System Path Types
var SystemPath = {
    USER_DATA: "userData",
    COMMON_FILES: "commonFiles",
    MY_DOCUMENTS: "myDocuments",
    APPLICATION: "application",
    EXTENSION: "extension"
};
