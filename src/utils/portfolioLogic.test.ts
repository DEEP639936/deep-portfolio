import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMailtoHref,
  filterSkillNodes,
  getConnectedNodeIds,
  interpolateObservatoryCamera,
  validateContactForm,
} from './portfolioLogic';
import {
  decodePdfDataUri,
  isPdfBytes,
  resolveResumePdfBytes,
} from './resumeDownload';
import {
  buildResendEmailBody,
  createSlidingWindowRateLimiter,
  escapeHtml,
  stripHeaderControls,
  validateServerContactPayload,
} from './contactServerLogic';
import { computeIntroPhaseState } from '../config/experienceConfig';
import { computeAwakeningBeat } from '../config/neuralAwakeningConfig';

test('getConnectedNodeIds highlights Python -> FastAPI -> ML neighborhood', () => {
  const connected = getConnectedNodeIds('python');
  assert.equal(connected.has('python'), true);
  assert.equal(connected.has('fastapi'), true);
  assert.equal(connected.has('ml'), true);
  assert.equal(connected.has('sql'), true);
  assert.equal(connected.has('vercel'), false);
});

test('getConnectedNodeIds returns empty set when nothing active', () => {
  assert.equal(getConnectedNodeIds(null).size, 0);
});

test('filterSkillNodes filters strictly by category and returns all for All', () => {
  const allNodes = filterSkillNodes('All');
  const dbNodes = filterSkillNodes('Databases');
  assert.ok(allNodes.length > 15);
  assert.deepEqual(
    dbNodes.map((n) => n.id).sort(),
    ['mysql', 'sqlite']
  );
});

test('validateContactForm rejects empty/invalid inputs and accepts valid data', () => {
  const invalid = validateContactForm({ name: 'A', email: 'bad', message: 'hi' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'Aarav Mehta',
    email: 'aarav@example.com',
    message: 'Interested in collaborating on a FastAPI and RAG pipeline.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('buildMailtoHref constructs properly encoded mailto URI', () => {
  const href = buildMailtoHref({
    recipient: 'deepbutani18@gmail.com',
    name: 'Priya Shah',
    email: 'priya@example.com',
    message: 'Hello Deep, reaching out regarding an AI engineering role.',
  });
  assert.ok(href.startsWith('mailto:deepbutani18@gmail.com?'));
  assert.ok(href.includes('subject=Portfolio%20Inquiry%20from%20Priya%20Shah'));
  assert.ok(href.includes('Email%3A%20priya%40example.com'));
  assert.equal(href.includes('+'), false);
});

test('interpolateObservatoryCamera clamps bounds and blends smoothly', () => {
  const start = interpolateObservatoryCamera(-0.2);
  const end = interpolateObservatoryCamera(1.5);
  const mid = interpolateObservatoryCamera(0.5);

  assert.deepEqual(start.cameraPos, [0, 0.4, 15.5]);
  assert.deepEqual(end.cameraPos, [0, 0, 14.2]);
  assert.ok(mid.cameraPos[2] < 15.5 && mid.cameraPos[2] >= 9.5);
});

test('isPdfBytes & decodePdfDataUri validate PDF magic header strictly', () => {
  const samplePdf = Buffer.from('%PDF-1.5\n%test').toString('base64');
  const uri = `data:application/pdf;base64,${samplePdf}`;
  const decoded = decodePdfDataUri(uri);
  assert.equal(isPdfBytes(decoded), true);
  assert.equal(isPdfBytes(new Uint8Array([0x3c, 0x21, 0x44, 0x4f])), false);
});

test('resolveResumePdfBytes falls back to bundled PDF when proxy returns HTML or 403', async () => {
  const bundled = `data:application/pdf;base64,${Buffer.from('%PDF-1.5\nbundled').toString('base64')}`;
  const htmlBytes = Buffer.from('<!doctype html><html>Auth</html>');

  const resolved = await resolveResumePdfBytes({
    urls: ['/Deep_Resume.pdf'],
    fallbackDataUri: bundled,
    fetchImpl: async () => ({
      ok: true,
      arrayBuffer: async () => htmlBytes.buffer.slice(htmlBytes.byteOffset, htmlBytes.byteOffset + htmlBytes.byteLength),
    }),
  });

  assert.equal(resolved.source, 'bundled');
  assert.equal(isPdfBytes(resolved.bytes), true);
});

test('validateServerContactPayload strips header controls, catches honeypot, and escapes HTML in email body', () => {
  assert.equal(stripHeaderControls('Hello\r\nBcc: evil@x.com'), 'Hello Bcc: evil@x.com');
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');

  const bot = validateServerContactPayload({
    name: 'Bot',
    email: 'bot@example.com',
    message: 'Spam message body here',
    website: 'http://spam.invalid',
  });
  assert.equal(bot.isSpamBot, true);
  assert.equal(bot.valid, false);

  const valid = validateServerContactPayload({
    name: 'Riya\r\nPatel',
    email: 'riya@example.com',
    subject: 'AI Role <Test>',
    message: 'Hello Deep, we would love to discuss an ML internship.',
  });
  assert.equal(valid.valid, true);
  assert.ok(valid.data);

  const payload = buildResendEmailBody({
    from: 'Portfolio <onboarding@resend.dev>',
    to: 'deepbutani18@gmail.com',
    payload: valid.data,
  });
  assert.equal(payload.reply_to, 'riya@example.com');
  assert.deepEqual(payload.to, ['deepbutani18@gmail.com']);
  assert.equal(payload.html.includes('<Test>'), false);
  assert.equal(payload.html.includes('&lt;Test&gt;'), true);
});

test('createSlidingWindowRateLimiter enforces maxRequests and resets after window', () => {
  const limiter = createSlidingWindowRateLimiter({ maxRequests: 2, windowMs: 1000 });
  assert.equal(limiter.allow('1.2.3.4', 100).allowed, true);
  assert.equal(limiter.allow('1.2.3.4', 200).allowed, true);
  const blocked = limiter.allow('1.2.3.4', 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
  assert.equal(limiter.allow('1.2.3.4', 1200).allowed, true);
});

test('computeIntroPhaseState progresses deterministically from neural field to convergence to exit', () => {
  const start = computeIntroPhaseState(0, 5800);
  assert.equal(start.progressPct, 0);
  assert.equal(start.nameReveal, false);
  assert.equal(start.exiting, false);

  const mid = computeIntroPhaseState(3200, 5800);
  assert.ok(mid.progressPct >= 95);
  assert.ok(mid.converge > 0.5 && mid.converge <= 1);
  assert.equal(mid.nameReveal, true);
  assert.equal(mid.exiting, false);

  const exit = computeIntroPhaseState(5400, 5800);
  assert.equal(exit.subtitleReveal, true);
  assert.equal(exit.exiting, true);
  assert.ok(exit.exitProgress > 0 && exit.exitProgress <= 1);

  const clamped = computeIntroPhaseState(99999, 5800);
  assert.equal(clamped.t, 1);
  assert.equal(clamped.progressPct, 100);
  assert.equal(clamped.exitProgress, 1);
});

test('computeAwakeningBeat maps the 12s photo-free particle sculpture timeline accurately', () => {
  const b0 = computeAwakeningBeat(0);
  assert.equal(b0.beat, 'void');
  assert.equal(b0.progressPct, 0);
  assert.equal(b0.birthProgress, 0);

  const b1 = computeAwakeningBeat(2.8);
  assert.equal(b1.beat, 'neural-birth');
  assert.ok(b1.birthProgress > 0 && b1.birthProgress < 1);
  assert.equal(b1.assembleProgress, 0);

  const b2 = computeAwakeningBeat(5.8);
  assert.equal(b2.beat, 'assemble');
  assert.ok(b2.assembleProgress > 0 && b2.assembleProgress < 1);
  assert.ok(b2.writeHeadOpacity > 0);

  const b3 = computeAwakeningBeat(8.8);
  assert.equal(b3.beat, 'hold-reveal');
  assert.equal(b3.assembleProgress, 1);
  assert.ok(b3.titleProgress > 0.5);
  assert.ok(b3.taglineProgress > 0);

  const b4 = computeAwakeningBeat(11.3);
  assert.equal(b4.beat, 'fly-through');
  assert.ok(b4.exitProgress > 0 && b4.exitProgress < 1);
  assert.ok(b4.bloomFlash > 0);

  const end = computeAwakeningBeat(99);
  assert.equal(end.timeSec, 12.0);
  assert.equal(end.exitProgress, 1);
  assert.equal(end.normalized, 1);
});
