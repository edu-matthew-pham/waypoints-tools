# Python, for the Code extension

Pyodide 314.0.7 (Python 3.14 in the browser, MPL 2.0, https://pyodide.org), the five files Python itself needs. `pyodide-lock.json` lists no packages, as none are here.

`src/code-runner.js` loads them, and only when an app has a code part in Python. Apps someone downloaded load them from `tools.learningwaypoints.com/app-builder/python/`, so **keep an old version's folder when adding a new one**.

The files are unchanged copies from waypoints-tutorials (`vendor/pyodide/`), apart from the shorter lock file.
