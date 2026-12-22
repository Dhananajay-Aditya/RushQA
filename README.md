# RushQA
A Claude Code QA agent and read-only Node.js MCP server for [Bangalore Rush 3D](https://github.com/dhananajay-aditya/Bangalore-Rush-3D). The model chooses which trips to investigate and summarizes risk. Deterministic checks run locally without a model.

## Run
Use Node 20+ from this directory. By default the server reads ~/Desktop/Bangalore Rush 3D/js/routes-data.js. For another checkout, set the variable below before launching the client.

    export RUSH_DATA="/absolute/path/to/Bangalore-Rush-3D/js/routes-data.js"
    node test.mjs
    node rush.mjs --scan

The tests expect the 15-place game dataset. report.json is a sample scan. No game files are included.

## Demo
Start Claude Code here, review and enable the project MCP server, and ask “Use route-reviewer to check the game routes before release.” The client supplies model access. Tool results go to the client. The server parses JSON without executing game scripts, exposes no write tools and makes no network requests. The reviewer decides whether to change the game or ship. Stop the session or disable rushqa to switch it off.

The scan checks ordered pairs among known places, positive distances and durations, geographic coordinate ranges, checkpoint counts and main-road totals with a rounding allowance. A missing alternative is valid because the game uses a fallback ratio. It cannot detect a place absent from all pairs, verify real traffic, or test rendering and gameplay. The MCP summary samples ten flagged trips. The CLI prints all results.
