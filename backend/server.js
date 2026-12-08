
const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const app = express();

app.use(cors());
app.use(express.json({ limit: "100kb" }));

const PORT = 5000;

const compilers = {
    c: {
        file: "main.c",
        compile: () => ["gcc", ["main.c", "-o", "program.exe"]],
        run: () => ["./program.exe", []]
    },
    cpp: {
        file: "main.cpp",
        compile: () => ["g++", ["main.cpp", "-o", "program.exe"]],
        run: () => ["./program.exe", []]
    },
    java: {
        file: "Main.java",
        compile: () => ["javac", ["Main.java"]],
        run: () => ["java", ["Main"]]
    }
};

function execute(command, args, cwd, input = "") {
    return new Promise((resolve) => {
        let stdout = "";
        let stderr = "";
        let finished = false;

        const child = spawn(command, args, {
            cwd,
            windowsHide: true
        });

        const timer = setTimeout(() => {
            if (!finished) {
                finished = true;
                child.kill();

                resolve({
                    success: false,
                    output: stdout,
                    error: "Execution timed out (5 seconds)."
                });
            }
        }, 5000);

        child.stdout.on("data", data => {
            stdout += data.toString();
        });

        child.stderr.on("data", data => {
            stderr += data.toString();
        });

        child.on("error", error => {
            if (finished) return;

            finished = true;
            clearTimeout(timer);

            resolve({
                success: false,
                output: stdout,
                error: "Compiler error: " + error.message
            });
        });

        child.on("close", code => {
            if (finished) return;

            finished = true;
            clearTimeout(timer);

            resolve({
                success: code === 0,
                output: stdout,
                error: stderr,
                exitCode: code
            });
        });

        // Send user input to the program
        child.stdin.end(input);
    });
}

app.post("/api/compile", async (req, res) => {
    const {
        code,
        language,
        input = ""
    } = req.body;

    if (typeof code !== "string" || !code.trim()) {
        return res.status(400).json({
            success: false,
            error: "Please enter your code."
        });
    }

    if (typeof input !== "string") {
        return res.status(400).json({
            success: false,
            error: "Input must be text."
        });
    }

    if (input.length > 10000) {
        return res.status(400).json({
            success: false,
            error: "Input is too long."
        });
    }

    if (!compilers[language]) {
        return res.status(400).json({
            success: false,
            error: "Unsupported language. Choose C, C++ or Java."
        });
    }

    const jobDir = fs.mkdtempSync(
        path.join(os.tmpdir(), "syntrix-")
    );

    try {
        const config = compilers[language];

        fs.writeFileSync(
            path.join(jobDir, config.file),
            code
        );

        // Compile the program
        const [compileCommand, compileArgs] =
            config.compile(jobDir);

        const compilation = await execute(
            compileCommand,
            compileArgs,
            jobDir
        );

        if (!compilation.success) {
            return res.json({
                success: false,
                output: "",
                error: compilation.error || "Compilation failed."
            });
        }

        // Run program with user input
        const [runCommand, runArgs] = config.run();

        const execution = await execute(
            runCommand,
            runArgs,
            jobDir,
            input
        );

        return res.json({
            success: execution.success,
            output: execution.output,
            error: execution.error || "",
            exitCode: execution.exitCode
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            output: "",
            error: error.message
        });

    } finally {
        fs.rmSync(jobDir, {
            recursive: true,
            force: true
        });
    }
});

app.get("/", (req, res) => {
    res.send("Syntrix Backend is running!");
});

app.listen(PORT, () => {
    console.log("================================");
    console.log("     SYNTRIX BACKEND SERVER");
    console.log("================================");
    console.log(`Server running at http://localhost:${PORT}`);
});
