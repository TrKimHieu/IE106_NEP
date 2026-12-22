/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SAMPLE_CODE, PASSWORD_MIN, isCode, isEmail, resetErrors, signupErrors } from './authForm';

const ok = { name: 'An', email: 'a@b.co', password: '123456', confirm: '123456' };

test('valid sign-up has no errors', () => {
  assert.deepEqual(signupErrors(ok), {});
  assert.equal(PASSWORD_MIN, 6);
  assert.equal(SAMPLE_CODE, '123456');
});

test('each field reports its own message', () => {
  assert.deepEqual(signupErrors({ ...ok, name: '  ' }), { name: 'Bạn chưa nhập tên' });
  assert.deepEqual(signupErrors({ ...ok, email: 'ab.co' }), { email: 'Email sai định dạng. Ví dụ đúng: ban@vidu.com' });
  assert.deepEqual(signupErrors({ ...ok, email: ' ' }), { email: 'Bạn chưa nhập email' });
  assert.deepEqual(signupErrors({ ...ok, password: '12345', confirm: '12345' }), { password: 'Mật khẩu quá ngắn, còn thiếu 1 ký tự' });
  assert.deepEqual(signupErrors({ ...ok, confirm: '654321' }), { confirm: 'Hai mật khẩu không khớp nhau' });
});

test('an untouched form reports every field, the repeated password too', () => {
  assert.deepEqual(Object.keys(signupErrors({ name: '', email: '', password: '', confirm: '' })), ['name', 'email', 'password', 'confirm']);
});

test('email trimmed', () => {
  assert.equal(isEmail('  a@b.co '), true);
  assert.deepEqual(signupErrors({ ...ok, email: ' a@b.co ' }), {});
});

test('code is exactly six digits', () => {
  assert.equal(isCode('123456'), true);
  assert.equal(isCode('12345'), false);
  assert.equal(isCode('12a456'), false);
});

test('reset uses the same password messages', () => {
  assert.deepEqual(resetErrors({ password: '123456', confirm: '123456' }), {});
  assert.deepEqual(resetErrors({ password: '1', confirm: '2' }), { password: 'Mật khẩu quá ngắn, còn thiếu 5 ký tự', confirm: 'Hai mật khẩu không khớp nhau' });
});
