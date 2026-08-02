import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { getDefaultCurrencyCode } from './currency';
import { encryptPayload, decryptPayload } from './security';

test('detects a sensible default currency from the browser locale', () => {
  expect(getDefaultCurrencyCode('en-US')).toBe('USD');
  expect(getDefaultCurrencyCode('en-GB')).toBe('GBP');
  expect(getDefaultCurrencyCode('de-DE')).toBe('EUR');
});

test('renders the dashboard and allows adding a transaction', async () => {
  render(<App />);

  const passwordInput = screen.getByPlaceholderText(/choose a password/i);
  const confirmInput = screen.getByPlaceholderText(/confirm password/i);
  await userEvent.type(passwordInput, 'test-pass');
  await userEvent.type(confirmInput, 'test-pass');
  await userEvent.click(screen.getByRole('button', { name: /create vault lock/i }));

  expect(await screen.findByRole('heading', { name: /financial overview/i })).toBeInTheDocument();
  expect(await screen.findByText(/spending by category/i)).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /transactions/i }));

  await userEvent.type(screen.getByPlaceholderText(/description/i), 'Groceries');
  await userEvent.type(screen.getByPlaceholderText(/amount/i), '42.50');
  await userEvent.type(screen.getByPlaceholderText(/category \(e\.g\. food\)/i), 'Food');
  await userEvent.click(screen.getByRole('button', { name: /save transaction/i }));

  expect(screen.getByText('Groceries')).toBeInTheDocument();
  expect(screen.getByText('Food')).toBeInTheDocument();
});

test('allows changing the displayed currency', async () => {
  render(<App />);

  const currencyControl = screen.getByLabelText(/currency/i);
  await userEvent.selectOptions(currencyControl, 'EUR');

  expect(screen.getByText(/€|EUR/i)).toBeInTheDocument();
});

test('encrypts and decrypts payloads with a password', async () => {
  const payload = { hello: 'world', count: 3 };
  const encrypted = await encryptPayload(payload, 'secret-pass');
  const roundTrip = await decryptPayload<typeof payload>(encrypted, 'secret-pass');

  expect(roundTrip).toEqual(payload);
});
