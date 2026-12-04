/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DEMO_CODE, PASSWORD_MIN, isCode, isEmail, resetErrors, signupErrors } from './authForm';

const ok = { name: 'An', email: 'a@b.co', password: '123456', confirm: '123456' };

test('valid sign-up has no errors', () => {
  assert.deepEqual(signupErrors(ok), {});
  assert.equal(PASSWORD_MIN, 6);
  assert.equal(DEMO_CODE, '123456');
});

test('each field reports its own message', () => {
  assert.deepEqual(signupErrors({ ...ok, name: '  ' }), { name: 'Nhập tên của bạn' });
  assert.deepEqual(signupErrors({ ...ok, email: 'ab.co' }), { email: 'Email chưa đúng' });
  assert.deepEqual(signupErrors({ ...ok, password: '12345', confirm: '12345' }), { password: 'Mật khẩu từ 6 ký tự' });
  assert.deepEqual(signupErrors({ ...ok, confirm: '654321' }), { confirm: 'Mật khẩu nhập lại chưa khớp' });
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
  assert.deepEqual(resetErrors({ password: '1', confirm: '2' }), { password: 'Mật khẩu từ 6 ký tự', confirm: 'Mật khẩu nhập lại chưa khớp' });
});
