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
    delete?: boolean;
}

function getLockedFilename(file: string): string {
    const parts = file.split('.');
    if (parts.length > 1) {
        // Insert .x before the last extension -> file.x.ext
        parts.splice(-1, 0, 'x');
        return parts.join('.');
    }
    // No extension -> file.x
    return `${file}.x`;
}

function getUnlockedFilename(file: string): { output: string; warned: boolean } {
    const parts = file.split('.');

    // file.x.ext -> file.ext
    if (parts.length > 2 && parts[parts.length - 2] === 'x') {
        parts.splice(parts.length - 2, 1);
        return { output: parts.join('.'), warned: false };
    }

    // file.x -> file (no extension case)
    if (parts.length === 2 && parts[parts.length - 1] === 'x') {
        return { output: parts[0], warned: false };
    }

    return { output: file, warned: true };
}

program
    .name('xorify')
    .description('A simple file obfuscation tool using XOR encryption')
    .version('1.0.0')
    .argument('<file>', 'File to process. This is the first argument and is required.')
    .option('-l, --lock', 'Lock (encrypt) mode')
    .option('-u, --unlock', 'Unlock (decrypt) mode')
    .option('-k, --keep', 'Keep the original file (deprecated: now the default behavior)')
    .option('-d, --delete', 'Delete/replace the original file (required for destructive behavior)')
    .requiredOption('-p, --password <string>', 'Password for encryption/decryption')
    .action(async (file: string, options: ProgramOptions) => {
        const { password, lock, unlock } = options;
        const keep = options.keep ?? true;
        const del = options.delete ?? false;

        if (lock && unlock) {
            console.error('[CLI] Error: --lock and --unlock are mutually exclusive.');
            process.exit(1);
        }
        if (del && keep) {
            // keep is now default, so this mostly means the user explicitly passed both flags
            console.error('[CLI] Error: --delete and --keep are mutually exclusive.');
            process.exit(1);
        }

        console.log(`[XORIFY] ${file} lock=${!!lock}, unlock=${!!unlock}, keep=${!!keep}, delete=${!!del}`);

        // Generate a temporary output file name
        const tempOutputFile = `${file}.tmp_xorify`;
        let finalOutputFile = file;
        
        if (lock || unlock) {
            if (lock) {
                finalOutputFile = getLockedFilename(file);
            } else if (unlock) {
                const { output, warned } = getUnlockedFilename(file);
                finalOutputFile = output;
                if (warned) {
                    console.log(
                        `[CLI] Warning: File ${file} doesn't appear to be in the expected format for unlocking (name.x.ext or name.x)`
                    );
                }
            }
        }
        

        try {
            // Always process to a temporary file first
            await xorFile(file, tempOutputFile, password);

            // If the final output is different from the input
            if (file !== finalOutputFile) {
                fs.renameSync(tempOutputFile, finalOutputFile);
                if (del) {
                    fs.unlinkSync(file);
                }
            } else {
                // file === finalOutputFile
                if (del) {
                    // destructive, in-place replacement
                    fs.unlinkSync(file);
                    fs.renameSync(tempOutputFile, file);
                } else {
                    // non-destructive default: keep original, write output to a derived name
                    const nonDestructiveOutput = getLockedFilename(file);
                    fs.renameSync(tempOutputFile, nonDestructiveOutput);
                }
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