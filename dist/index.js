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
exports.getKeyFromPassword = getKeyFromPassword;
exports.xorBuffer = xorBuffer;
exports.xorFile = xorFile;
const fs = __importStar(require("fs"));
const crypto = __importStar(require("crypto"));
// Derive 32-byte key from password using SHA-256
function getKeyFromPassword(password) {
    return crypto.createHash('sha256').update(password).digest();
}
// XOR buffer with key (loop key if shorter)
function xorBuffer(buffer, key) {
    const output = Buffer.alloc(buffer.length);
    for (let i = 0; i < buffer.length; i++) {
        output[i] = buffer[i] ^ key[i % key.length];
    }
    return output;
}
// Obfuscate or de-obfuscate a file
function xorFile(inputPath, outputPath, password) {
    return new Promise((resolve, reject) => {
        const key = getKeyFromPassword(password);
        const inputStream = fs.createReadStream(inputPath);
        const outputStream = fs.createWriteStream(outputPath);
        let dataEvents = 0;
        inputStream.on('data', (chunk) => {
            dataEvents++;
            // console.log(`[xorFile] Data event ${dataEvents} for ${inputPath}`); // Uncomment for very verbose logging
            try {
                const xored = xorBuffer(chunk, key);
                outputStream.write(xored);
            }
            catch (err) {
                console.error(`[xorFile] Error during xorBuffer or write for ${inputPath}:`, err);
                // Ensure streams are destroyed and promise is rejected
                if (!inputStream.destroyed)
                    inputStream.destroy();
                if (!outputStream.destroyed)
                    outputStream.destroy();
                reject(err);
            }
        });
        inputStream.on('end', () => {
            // The callback to outputStream.end() is invoked after the 'finish' event is emitted.
            outputStream.end(() => {
                resolve();
            });
        });
        inputStream.on('error', (err) => {
            console.error(`[xorFile] Read error on ${inputPath}:`, err);
            if (!outputStream.destroyed)
                outputStream.destroy(); // Clean up output stream
            reject(err);
        });
        outputStream.on('error', (err) => {
            console.error(`[xorFile] Write error on ${outputPath}:`, err);
            if (!inputStream.destroyed)
                inputStream.destroy(); // Clean up input stream
            reject(err);
        });
    });
}
