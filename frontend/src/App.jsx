
import { useState } from "react";
import "./App.css";

function App() {
    const [language, setLanguage] = useState("c");

    const [code, setCode] = useState(`#include <stdio.h>

int main() {
    printf("Hello from Syntrix C!");
    return 0;
}`);

    const [fileName, setFileName] = useState("program");
    const [output, setOutput] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [saveMessage, setSaveMessage] = useState("");

    const examples = {
        c: `#include <stdio.h>

int main() {
    printf("Hello from Syntrix C!");
    return 0;
}`,
        cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello from Syntrix C++!" << endl;
    return 0;
}`,
        java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Syntrix Java!");
    }
}`
    };

    // Change programming language
    const handleLanguageChange = (newLanguage) => {
        setLanguage(newLanguage);
        setCode(examples[newLanguage]);
        setFileName(newLanguage === "java" ? "Main" : "program");
        setOutput("");
        setError("");
        setSaveMessage("");
    };

    // Save code as a file
    const saveFile = () => {
        if (!code.trim()) {
            setError("Please write some code before saving.");
            return;
        }

        const extensions = {
            c: ".c",
            cpp: ".cpp",
            java: ".java"
        };

        const name = fileName.trim() || "program";

        // Java backend currently expects Main.java
        const finalName = language === "java"
            ? "Main.java"
            : name.endsWith(extensions[language])
                ? name
                : name + extensions[language];

        const blob = new Blob([code], {
            type: "text/plain;charset=utf-8"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = finalName;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        setSaveMessage(`${finalName} saved successfully!`);
        setError("");
    };

    // Run program
    const runCode = async () => {
        setLoading(true);
        setOutput("");
        setError("");
        setSaveMessage("");

        try {
            const response = await fetch(
                "http://localhost:5000/api/compile",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        language,
                        code
                    })
                }
            );

            const data = await response.json();

            if (data.success) {
                setOutput(
                    data.output || "Program executed successfully."
                );
            } else {
                setOutput(data.output || "");
                setError(data.error || "Compilation failed.");
            }

        } catch (err) {
            setError(
                "Backend connection failed. Please start the Syntrix backend."
            );
        }

        setLoading(false);
    };

    return (
        <div className="app">

            <header className="header">
                <h1>SYNTRIX</h1>
                <p>Multi-Language Compiler</p>
            </header>

            <main className="container">

                {/* Editor Toolbar */}
                <div className="toolbar">

                    <div className="toolbar-item">
                        <label htmlFor="language">
                            Select Language
                        </label>

                        <select
                            id="language"
                            value={language}
                            onChange={(e) =>
                                handleLanguageChange(e.target.value)
                            }
                        >
                            <option value="c">C</option>
                            <option value="cpp">C++</option>
                            <option value="java">Java</option>
                        </select>
                    </div>

                    <div className="toolbar-item">
                        <label htmlFor="fileName">
                            File Name
                        </label>

                        <input
                            id="fileName"
                            type="text"
                            value={fileName}
                            onChange={(e) =>
                                setFileName(e.target.value)
                            }
                            placeholder="Enter file name"
                            disabled={language === "java"}
                        />

                        {language === "java" && (
                            <small className="file-hint">
                                Java file: Main.java
                            </small>
                        )}
                    </div>

                    <button
                        className="save-button"
                        onClick={saveFile}
                    >
                        💾 Save File
                    </button>

                    <button
                        className="run-button"
                        onClick={runCode}
                        disabled={loading}
                    >
                        {loading ? "Running..." : "▶ Run Code"}
                    </button>

                </div>

                {/* Code Editor */}
                <section className="editor-section">
                    <h2>Code Editor</h2>

                    <textarea
                        className="code-editor"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        spellCheck="false"
                        placeholder="Write your code here..."
                    />
                </section>

                {/* Save Message */}
                {saveMessage && (
                    <div className="save-message">
                        ✓ {saveMessage}
                    </div>
                )}

                {/* Output */}
                <section className="output-section">
                    <h2>Program Output</h2>

                    <pre className="output-box">
                        {output || "Output will appear here..."}
                    </pre>
                </section>

                {/* Errors */}
                <section className="error-section">
                    <h2>Compiler / Runtime Errors</h2>

                    <pre className="error-box">
                        {error || "No errors."}
                    </pre>
                </section>

            </main>

            <footer>
                <p>© 2026 SYNTRIX Compiler Project</p>
            </footer>

        </div>
    );
}

export default App;
