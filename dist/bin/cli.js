#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const __1 = require(".."); // Adjusted import path if index.ts is in src/
const fs = __importStar(require("fs"));
commander_1.program
    .name('xorify')
    .description('A simple file obfuscation tool using XOR encryption')
    .version('1.0.0')
    .argument('<file>', 'File to process. This is the first argument and is required.')
    .option('-l, --lock', 'Lock (encrypt) mode')
    .option('-u, --unlock', 'Unlock (decrypt) mode')
    .option('-k, --keep', 'Keep the original file')
    .requiredOption('-p, --password <string>', 'Password for encryption/decryption')
    .action(async (file, options) => {
    const { password, lock, unlock, keep } = options;
    console.log(`[XORIFY] ${file} lock=${!!lock}, unlock=${!!unlock}, keep=${!!keep}`);
    // Generate a temporary output file name
    const tempOutputFile = `${file}.tmp_xorify`;
    let finalOutputFile = file;
    if (lock || unlock) {
        const parts = file.split('.');
        if (parts.length > 1 && lock) {
            // Insert .x before the last extension
            parts.splice(-1, 0, 'x'); // This creates file.x.ext
            finalOutputFile = parts.join('.');
        }
        else if (unlock) {
            // For unlock, we need to handle the pattern created by lock (file.x.ext)
            if (parts.length > 2 && parts[parts.length - 2] === 'x') {
                // This handles file.x.ext pattern
                parts.splice(parts.length - 2, 1); // Remove the 'x' part
                finalOutputFile = parts.join('.');
            }
            else {
                console.log(`[CLI] Warning: File ${file} doesn't appear to be in the expected format for unlocking (name.x.ext)`);
            }
        }
    }
    try {
        // Always process to a temporary file first
        await (0, __1.xorFile)(file, tempOutputFile, password);
        // If the final output is different from the input
        if (file !== finalOutputFile) {
            fs.renameSync(tempOutputFile, finalOutputFile);
            if (!keep) {
                fs.unlinkSync(file);
            }
        }
        else { // file === finalOutputFile (in-place processing)
            // Delete the original and rename the temp file to the original name
            fs.unlinkSync(file);
            fs.renameSync(tempOutputFile, file);
        }
    }
    catch (error) {
        console.error(`[CLI] Error during xorFile or subsequent operations for ${file}:`, error);
        // Clean up the temporary file if it exists
        if (fs.existsSync(tempOutputFile)) {
            try {
                console.log(`[CLI] Attempting to clean up temporary file: ${tempOutputFile}`);
                fs.unlinkSync(tempOutputFile);
                console.log(`[CLI] Cleaned up ${tempOutputFile}`);
            }
            catch (cleanupError) {
                console.error(`[CLI] Error cleaning up ${tempOutputFile}:`, cleanupError);
            }
        }
        process.exit(1);
    }
});
commander_1.program.parse(process.argv);
