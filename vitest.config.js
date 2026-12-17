// Copyright: Ajatt-Tools and contributors; https://github.com/Ajatt-Tools
// License: GNU AGPL, version 3 or later; http://www.gnu.org/licenses/agpl.html

import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        // Each card gets its own JSDOM window and event listeners.
        environment: "node",
        include: ["tests/**/*.test.ts"],
    },
});
