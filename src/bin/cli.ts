#!/usr/bin/env node

import { program } from 'commander';
import { xorFile } from '..'; // Adjusted import path if index.ts is in src/
import * as fs from 'fs';
import * as path from 'path'; // Import path for basename

interface ProgramOptions {
    password: string;
    lock?: boolean;
    unlock?: boolean;
    keep?: boolean;
}

program
    .name('xorify')
    .description('A simple file obfuscation tool using XOR encryption')
    .version('1.0.0')
    .argument('<file>', 'File to process. This is the first argument and is required.')
    .option('-l, --lock', 'Lock (encrypt) mode')
    .option('-u, --unlock', 'Unlock (decrypt) mode')
    .option('-k, --keep', 'Keep the original file')
    .requiredOption('-p, --password <string>', 'Password for encryption/decryption')
    .action(async (file: string, options: ProgramOptions) => {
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
            } else if (unlock) {
                // For unlock, we need to handle the pattern created by lock (file.x.ext)
                if (parts.length > 2 && parts[parts.length - 2] === 'x') {
                    // This handles file.x.ext pattern
                    parts.splice(parts.length - 2, 1); // Remove the 'x' part
                    finalOutputFile = parts.join('.');
                } else {
                    console.log(`[CLI] Warning: File ${file} doesn't appear to be in the expected format for unlocking (name.x.ext)`);
                }
            }
        }
        

        try {
            // Always process to a temporary file first
            await xorFile(file, tempOutputFile, password);

            // If the final output is different from the input, and the input should be kept
            if (keep && file !== finalOutputFile) {
                // Just rename the temp file to the final output
                fs.renameSync(tempOutputFile, finalOutputFile);
            } 
            // If the final output is different from the input, and the input should not be kept
            else if (!keep && file !== finalOutputFile) {
                // Rename the temp file to the final output
                fs.renameSync(tempOutputFile, finalOutputFile);
                fs.unlinkSync(file);
            }
            // If the final output is the same as the input (in-place processing)
            else { // file === finalOutputFile
                // Delete the original and rename the temp file to the original name
                fs.unlinkSync(file);
                fs.renameSync(tempOutputFile, file);
            }
        } catch (error) {
            console.error(`[CLI] Error during xorFile or subsequent operations for ${file}:`, error);
            // Clean up the temporary file if it exists
            if (fs.existsSync(tempOutputFile)) {
                try {
                    console.log(`[CLI] Attempting to clean up temporary file: ${tempOutputFile}`);
                    fs.unlinkSync(tempOutputFile);
                    console.log(`[CLI] Cleaned up ${tempOutputFile}`);
                } catch (cleanupError) {
                    console.error(`[CLI] Error cleaning up ${tempOutputFile}:`, cleanupError);
                }
            }
            process.exit(1);
        }
    });

program.parse(process.argv);