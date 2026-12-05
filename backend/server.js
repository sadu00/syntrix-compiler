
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
        compile: (dir) => ["gcc", ["main.c", "-o", "program.exe"]],
        run: () => ["./program.exe", []]
    },
    cpp: {
        file: "main.cpp",
        compile: (dir) => ["g++", ["main.cpp", "-o", "program.exe"]],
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

        const process = spawn(command, args, {
            cwd,
            windowsHide: true
        });

        const timer = setTimeout(() => {
            if (!finished) {
                finished = true;
                process.kill();
                resolve({
                    success: false,
                    output: stdout,
                    error: "Execution timed out (5 seconds)."
                });
            }
        }, 5000);

        process.stdout.on("data", data => {
            stdout += data.toString();
        });

        process.stderr.on("data", data => {
            stderr += data.toString();
        });

        process.on("error", error => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);

            resolve({
                success: false,
                output: stdout,
                error: "Compiler error: " + error.message
            });
        });

        process.on("close", code => {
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

        if (input) {
            process.stdin.write(input);
        }

        process.stdin.end();
    });
}

app.post("/api/compile", async (req, res) => {
    const { code, language } = req.body;

    if (typeof code !== "string" || !code.trim()) {
        return res.status(400).json({
            success: false,
            error: "Please enter your code."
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

        const [runCommand, runArgs] = config.run();

        const execution = await execute(
            runCommand,
            runArgs,
            jobDir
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
