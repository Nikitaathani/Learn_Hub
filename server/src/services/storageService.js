'use strict';

/**
 * File storage abstraction.
 *
 * When S3-compatible storage is configured (see config.s3), files live in the
 * bucket so they survive container restarts/deploys. Otherwise everything stays
 * on the local uploads/ disk directory, so local development is unchanged.
 *
 * Object keys are plain basenames (a random UUID plus extension), matching how
 * materials.file_path is stored. `localPath()` guards against traversal by
 * rejecting anything that is not a bare filename.
 */

const fs = require('fs');
const path = require('path');
const config = require('../config/env');

let client = null;

function remoteEnabled() {
  return Boolean(config.s3);
}

/**
 * Local-disk storage is only a development/test convenience. In production the
 * app must write to the bucket: a missing bucket or a failed bucket call never
 * silently falls back to writing a local file.
 */
function localFallbackAllowed() {
  return config.nodeEnv !== 'production';
}

function getClient() {
  if (!remoteEnabled()) return null;
  if (!client) {
    const { S3Client } = require('@aws-sdk/client-s3');
    client = new S3Client({
      region: config.s3.region,
      endpoint: config.s3.endpoint,
      forcePathStyle: config.s3.forcePathStyle,
      credentials: {
        accessKeyId: config.s3.accessKeyId,
        secretAccessKey: config.s3.secretAccessKey
      }
    });
  }
  return client;
}

/**
 * Return a safe object key (bare filename) or null if the value is not one.
 */
function safeKey(key) {
  if (!key || typeof key !== 'string') return null;
  const base = path.basename(key);
  return base === key ? base : null;
}

function localPath(key) {
  const safe = safeKey(key);
  return safe ? path.join(config.uploadDir, safe) : null;
}

/**
 * Store a file from a local path under `key`. Local mode copies it into the
 * uploads directory; remote mode uploads it to the bucket.
 */
async function uploadFile(sourcePath, key, contentType) {
  const safe = safeKey(key);
  if (!safe) throw new Error('Invalid storage key');

  if (!remoteEnabled()) {
    if (!localFallbackAllowed()) {
      // Production must never persist uploads to the container's local disk;
      // the caller turns this into a clear 503.
      throw new Error('Object storage is not configured; refusing to write to the local disk in production.');
    }
    const dest = path.join(config.uploadDir, safe);
    if (path.resolve(sourcePath) !== path.resolve(dest)) {
      fs.copyFileSync(sourcePath, dest);
    }
    console.log(`[storage] saved to local disk: ${safe}`);
    return safe;
  }

  const { PutObjectCommand } = require('@aws-sdk/client-s3');
  await getClient().send(
    new PutObjectCommand({
      Bucket: config.s3.bucket,
      Key: safe,
      Body: fs.createReadStream(sourcePath),
      ContentType: contentType || 'application/octet-stream'
    })
  );
  console.log(`[storage] uploaded to bucket "${config.s3.bucket}": ${safe}`);
  return safe;
}

/**
 * Delete an object. Errors are swallowed so a missing file never breaks a
 * delete/cleanup flow.
 */
async function deleteObject(key) {
  const safe = safeKey(key);
  if (!safe) return false;

  if (!remoteEnabled()) {
    const dest = path.join(config.uploadDir, safe);
    if (fs.existsSync(dest)) {
      try {
        fs.unlinkSync(dest);
      } catch (e) {
        // ignore unlink errors
      }
    }
    return true;
  }

  try {
    const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
    await getClient().send(new DeleteObjectCommand({ Bucket: config.s3.bucket, Key: safe }));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Open a readable stream for an object, or null when it does not exist.
 * Returns { stream, contentLength, contentType }.
 */
async function openReadStream(key) {
  const safe = safeKey(key);
  if (!safe) return null;

  if (!remoteEnabled()) {
    const dest = path.join(config.uploadDir, safe);
    if (!fs.existsSync(dest)) return null;
    return {
      stream: fs.createReadStream(dest),
      contentLength: fs.statSync(dest).size,
      contentType: null
    };
  }

  try {
    const { GetObjectCommand } = require('@aws-sdk/client-s3');
    const out = await getClient().send(new GetObjectCommand({ Bucket: config.s3.bucket, Key: safe }));
    return {
      stream: out.Body,
      contentLength: out.ContentLength || null,
      contentType: out.ContentType || null
    };
  } catch (e) {
    return null;
  }
}

module.exports = {
  remoteEnabled,
  localFallbackAllowed,
  uploadFile,
  deleteObject,
  openReadStream
};
