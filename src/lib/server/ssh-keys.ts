import crypto from 'crypto';

export interface SshKeyPair {
	privateKey: string;
	publicKey: string;
}

/**
 * Generates an Ed25519 SSH key pair.
 * privateKey is in OpenSSH PEM format.
 * publicKey is in OpenSSH authorized_keys format: "ssh-ed25519 <base64> infracode".
 */
export function generateSshKeyPair(): SshKeyPair {
	const { privateKey: rawPrivate, publicKey: rawPublic } = crypto.generateKeyPairSync('ed25519', {
		privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
		publicKeyEncoding: { type: 'spki', format: 'der' }
	});

	// Convert DER-encoded public key to OpenSSH wire format
	const spkiDer = rawPublic as unknown as Buffer;
	// Ed25519 SPKI DER: strip the 12-byte ASN.1 header to get the raw 32-byte key
	const rawKeyBytes = spkiDer.slice(12);

	const keyType = Buffer.from('ssh-ed25519');
	const keyTypeLen = Buffer.allocUnsafe(4);
	keyTypeLen.writeUInt32BE(keyType.length, 0);

	const keyLen = Buffer.allocUnsafe(4);
	keyLen.writeUInt32BE(rawKeyBytes.length, 0);

	const wireFormat = Buffer.concat([keyTypeLen, keyType, keyLen, rawKeyBytes]);
	const publicKey = `ssh-ed25519 ${wireFormat.toString('base64')} infracode`;

	return { privateKey: rawPrivate as string, publicKey };
}
