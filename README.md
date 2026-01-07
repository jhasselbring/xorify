# xorify

A simple CLI tool for file obfuscation using XOR encryption.

## Features

- Encrypt (lock) or decrypt (unlock) files using a password.
- By default, keeps the original file (non-destructive).
- Use `--delete` / `-d` for destructive in-place replacement or to delete the source file after producing the output.
- Simple, fast, and cross-platform.

## Installation

```sh
npm install -g @tb.p/xorify
```

## Usage

```sh
xorify <file> -p <password> [options]
```

### Arguments

- `<file>`: Path to the file you want to process (required).

### Options

- `-p, --password <string>`: Password for encryption/decryption (required).
- `-l, --lock`: Lock (encrypt) the file.
- `-u, --unlock`: Unlock (decrypt) the file.
- `-d, --delete`: Delete/replace the original file (destructive).
- `-k, --keep`: Keep the original file (deprecated; this is now the default).

### Examples

**Encrypt a file:**
```sh
xorify secret.txt -l -p mypassword
```
This will create `secret.x.txt` (encrypted) and keep the original by default.

**Decrypt a file:**
```sh
xorify secret.x.txt -u -p mypassword
```
This will restore `secret.txt` and keep `secret.x.txt` by default.

**Destructive behavior (delete/replace the original):**
```sh
xorify secret.txt -l -p mypassword --delete
```

## How it works

- Uses XOR encryption with a key derived from your password (SHA-256).
- Encrypted files are renamed with `.x` before the extension.
- Decryption expects the `.x` pattern in the filename.

## License

MIT 