import { Buffer } from "node:buffer";

export const maxFrameBytes = 1024 * 1024;
export class FrameRefused extends Error {}

export function encodeFrame(value: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(value), "utf8");
  if (body.length > maxFrameBytes) throw new FrameRefused("Frame too large");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(body.length);
  return Buffer.concat([header, body]);
}

export function frameDecoder() {
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let buffered = Buffer.alloc(0);
  let failed = false;
  const refuse = (reason: string): never => {
    failed = true;
    buffered = Buffer.alloc(0);
    throw new FrameRefused(reason);
  };
  const parse = (body: Buffer): unknown => {
    try {
      return JSON.parse(text.decode(body));
    } catch {
      return refuse("Malformed frame");
    }
  };
  return {
    push(chunk: Buffer): unknown[] {
      if (failed) return refuse("Connection refused");
      buffered = Buffer.concat([buffered, chunk]);
      const frames: unknown[] = [];
      while (buffered.length >= 4) {
        const size = buffered.readUInt32LE(0);
        if (size > maxFrameBytes) return refuse("Frame too large");
        if (buffered.length < 4 + size) break;
        frames.push(parse(buffered.subarray(4, 4 + size)));
        buffered = buffered.subarray(4 + size);
      }
      return frames;
    },
    end() {
      if (failed) refuse("Connection refused");
      if (buffered.length > 0) refuse("Truncated frame");
    },
  };
}
