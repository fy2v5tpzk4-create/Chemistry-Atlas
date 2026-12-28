# Chemistry Atlas

[中文](README.md) · [Run locally](RUN.md) · [Release manifest](RELEASE_MANIFEST.md) · [Limitations](docs/LIMITS.md)

**1.0.0-rc.4 · Public source candidate**. A bilingual virtual chemistry lab for classroom simulation. Arrange apparatus on a two-dimensional canvas, look up elements and stocks, transfer virtual samples, record measurements and export reports. No account is needed for offline use.

## Start

Extract Public-Source.zip. From the folder containing package.json, run the following with Node.js 24.

~~~sh
node server.mjs
~~~

Open [the local lab](http://127.0.0.1:3000/) and select **EN**. Use the mode menu to start the tutorial and continue to independent practice, explore the sandbox, use the classroom scratchpad, or edit your own lesson, exam or puzzle template.

~~~sh
npm run build
~~~

Open dist/Chemistry-Atlas.html in a browser that permits local scripts. The server and build use Node built-ins only. Run npm run check with Node.js 24 and Python 3.10+. See [Contributing](CONTRIBUTING.md) for optional browser tests.

## Public scope

The snapshot contains original code, learner-facing controls, scientific facts, model rules, public worksheet givens and tests using non-confidential inputs. It excludes the private question bank, reference routes, marking output, hidden concentrations, unverified solubility tables and legacy screenshots. Affected controls are unavailable. Generic simulation, scoring and template code remain. This snapshot uses separate storage keys. Protect private copies and keep confidential material out of exports.

This teaching model covers specific virtual cases. Animation timing and colours are illustrative. Avoid using it for real laboratory procedures, safety decisions or official assessments. Read [model limits](docs/LIMITS.md) and the [element lookup guide](docs/periodic.md).

Original code is under the [MIT licence](LICENSE). Preserve [third-party notices](THIRD_PARTY), the [test-tool inventory](THIRD_PARTY_NOTICES.md) and their respective terms. The RC is unpublished. There is no hosted ranking service. See [Security](SECURITY.md).
