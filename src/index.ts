import * as fs from 'fs';
import * as crypto from 'crypto';
import * as path from 'path';

// Derive 32-byte key from password using SHA-256
function getKeyFromPassword(password: string): Buffer {
    return crypto.createHash('sha256').update(password).digest();
}

// XOR buffer with key (loop key if shorter)
function xorBuffer(buffer: Buffer, key: Buffer): Buffer {
    const output = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        output[i] = buffer[i] ^ key[i % key.length];
    }
    return output;
}

// Obfuscate or de-obfuscate a file
function xorFile(inputPath: string, outputPath: string, password: string): Promise<void> {
    return new Promise((resolve, reject) => {
        console.log(`[xorFile] Initializing for ${inputPath} -> ${outputPath}`);
        const key = getKeyFromPassword(password);
        const inputStream = fs.createReadStream(inputPath);
        const outputStream = fs.createWriteStream(outputPath);

        let dataEvents = 0;
        inputStream.on('data', (chunk: unknown) => {
            dataEvents++;
            // console.log(`[xorFile] Data event ${dataEvents} for ${inputPath}`); // Uncomment for very verbose logging
            try {
                const xored = xorBuffer(chunk as Buffer, key);
                outputStream.write(xored);
            } catch (err) {
                console.error(`[xorFile] Error during xorBuffer or write for ${inputPath}:`, err);
                // Ensure streams are destroyed and promise is rejected
                if (!inputStream.destroyed) inputStream.destroy();
                if (!outputStream.destroyed) outputStream.destroy();
                reject(err);
            }
        });

        inputStream.on('end', () => {
            console.log(`[xorFile] Input stream ended for ${inputPath}. Total data events: ${dataEvents}. Ending output stream for ${outputPath}.`);
            // The callback to outputStream.end() is invoked after the 'finish' event is emitted.
            outputStream.end(() => {
                console.log(`[xorFile] Output stream finished and closed for ${outputPath}. Resolving promise.`);
                resolve();
            });
        });

        inputStream.on('error', (err: Error) => {
            console.error(`[xorFile] Read error on ${inputPath}:`, err);
            if (!outputStream.destroyed) outputStream.destroy(); // Clean up output stream
            reject(err);
        });

        outputStream.on('error', (err: Error) => {
            console.error(`[xorFile] Write error on ${outputPath}:`, err);
            if (!inputStream.destroyed) inputStream.destroy(); // Clean up input stream
            reject(err);
        });
    });
}

export {
    getKeyFromPassword,
    xorBuffer,
    xorFile
};