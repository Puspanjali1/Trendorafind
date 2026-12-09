import { useState } from 'react';
import toast from 'react-hot-toast';
import Field from './Field.jsx';
import { api } from '../lib/api.js';

const UPI_RE = /^[\w.\-]{2,256}@[A-Za-z]{2,64}$/;

// Two separate boxes: one for the UPI ID, one for bank details. Each saves on its own.
export default function PayoutForm({ seller, onSaved }) {
  const current = seller.payout ?? {};

  const [upi, setUpi] = useState(current.upiId ?? '');
  const [upiError, setUpiError] = useState('');
  const [savingUpi, setSavingUpi] = useState(false);

  const [bank, setBank] = useState({
    accountHolderName: current.accountHolderName ?? '',
    accountNumber: current.accountNumber ?? '',
    ifsc: current.ifsc ?? '',
  });
  const [bankErrors, setBankErrors] = useState({});
  const [savingBank, setSavingBank] = useState(false);

  async function saveUpi(e) {
    e.preventDefault();
    const value = upi.trim();
    if (value && !UPI_RE.test(value)) {
      setUpiError('Enter a valid UPI ID, like name@bank');
      return;
    }
    setUpiError('');
    setSavingUpi(true);
    try {
      const data = await api('/seller/payout', { method: 'PATCH', body: { upiId: value } });
      onSaved(data);
      toast.success('UPI ID saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingUpi(false);
    }
  }

  async function saveBank(e) {
    e.preventDefault();
    const holder = bank.accountHolderName.trim();
    const account = bank.accountNumber.trim();
    const ifsc = bank.ifsc.trim().toUpperCase();
    const found = {};
    if (holder && holder.length < 2) found.accountHolderName = 'Enter the account holder name';
    if (account && !/^\d{6,18}$/.test(account)) found.accountNumber = 'Enter a valid account number (6 to 18 digits)';
    if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) found.ifsc = 'Enter a valid IFSC code, like SBIN0001234';
    setBankErrors(found);
    if (Object.keys(found).length) return;

    setSavingBank(true);
    try {
      const data = await api('/seller/payout', {
        method: 'PATCH',
        body: { accountHolderName: holder, accountNumber: account, ifsc },
      });
      onSaved(data);
      toast.success('Bank details saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingBank(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={saveUpi} noValidate className="card space-y-3 p-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">UPI ID</h2>
          <p className="mt-1 text-sm text-neutral-600">Payments can go straight to your UPI ID. Only the admin can see it.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input"
            placeholder="name@bank"
            value={upi}
            onChange={(e) => {
              setUpi(e.target.value);
              setUpiError('');
            }}
            autoComplete="off"
          />
          <button type="submit" className="btn-primary flex-shrink-0" disabled={savingUpi}>
            {savingUpi ? 'Saving…' : 'Save UPI ID'}
          </button>
        </div>
        {upiError && <p className="text-xs text-red-600">{upiError}</p>}
      </form>

      <form onSubmit={saveBank} noValidate className="card space-y-4 p-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Bank details</h2>
          <p className="mt-1 text-sm text-neutral-600">Use this instead of UPI if you prefer a bank transfer. Only the admin can see these.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Account holder name" error={bankErrors.accountHolderName}>
            <input className="input" value={bank.accountHolderName} onChange={(e) => setBank({ ...bank, accountHolderName: e.target.value })} autoComplete="off" />
          </Field>
          <Field label="Account number" error={bankErrors.accountNumber}>
            <input className="input" inputMode="numeric" value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value })} autoComplete="off" />
          </Field>
          <Field label="IFSC code" error={bankErrors.ifsc}>
            <input className="input uppercase" value={bank.ifsc} onChange={(e) => setBank({ ...bank, ifsc: e.target.value })} autoComplete="off" />
          </Field>
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingBank}>
          {savingBank ? 'Saving…' : 'Save bank details'}
        </button>
      </form>
    </div>
  );
}
