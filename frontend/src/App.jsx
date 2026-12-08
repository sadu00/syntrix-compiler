
import { useState, useRef } from "react";
import "./App.css";

function App() {
    const [language, setLanguage] = useState("c");
    const [input, setInput] = useState("");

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

    const fileInputRef = useRef(null);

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
        java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("Enter your marks: ");
        int marks = sc.nextInt();

        System.out.println("Your marks: " + marks);
    }
}`
    };

    // Change programming language
    const handleLanguageChange = (newLanguage) => {
        setLanguage(newLanguage);
        setCode(examples[newLanguage]);
        setFileName(newLanguage === "java" ? "Main" : "program");
        setInput("");
        setOutput("");
        setError("");
        setSaveMessage("");
    };

    // Open an existing code file
    const openFile = (event) => {
        const file = event.target.files[0];

        if (!file) return;

        const extension = file.name.split(".").pop().toLowerCase();

        const languageMap = {
            c: "c",
            cpp: "cpp",
            java: "java"
        };

        const selectedLanguage = languageMap[extension];

        if (!selectedLanguage) {
            setError("Please select a C, C++ or Java file.");
            event.target.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setCode(reader.result);
            setLanguage(selectedLanguage);

            const nameWithoutExtension =
                file.name.substring(0, file.name.lastIndexOf("."));

            setFileName(
                selectedLanguage === "java"
                    ? "Main"
                    : nameWithoutExtension
            );

            setInput("");
            setOutput("");
            setError("");
            setSaveMessage(`${file.name} opened successfully!`);
        };

        reader.onerror = () => {
            setError("Unable to open the selected file.");
        };

        reader.readAsText(file);
        event.target.value = "";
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

    // Run program with user input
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
                        code,
                        input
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
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="app">

            <header className="header">
                <h1 style={{ color: "#800000" }}>SYNTRIX</h1>
                <p>Multi-Language Compiler</p>
            </header>

            <main className="container">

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
                        className="open-button"
                        onClick={() => fileInputRef.current.click()}
                    >
                        📂 Open File
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".c,.cpp,.java"
                        style={{ display: "none" }}
                        onChange={openFile}
                    />

                    <button
                        className="run-button"
                        onClick={runCode}
                        disabled={loading}
                    >
                        {loading ? "Running..." : "▶ Run Code"}
                    </button>

                </div>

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

                {/* User Input Section */}
                <section style={{ marginTop: "25px" }}>
                    <h2 style={{
                        textAlign: "center",
                        color: "#c4a5ff"
                    }}>
                        User Input
                    </h2>

                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={"Enter input here...\nExample: 85"}
                        rows={4}
                        style={{
                            width: "100%",
                            boxSizing: "border-box",
                            padding: "15px",
                            borderRadius: "10px",
                            border: "1px solid #7250a5",
                            background: "#15111e",
                            color: "#ffffff",
                            fontSize: "15px",
                            resize: "vertical",
                            outline: "none"
                        }}
                    />

                    <p style={{
                        color: "#aaa",
                        fontSize: "12px",
                        textAlign: "center"
                    }}>
                        Enter values here before clicking Run Code.
                        Use a new line for each input value.
                    </p>
                </section>

                {saveMessage && (
                    <div className="save-message">
                        ✓ {saveMessage}
                    </div>
                )}

                <section className="output-section">
                    <h2>Program Output</h2>

                    <pre className="output-box">
                        {output || "Output will appear here..."}
                    </pre>
                </section>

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
