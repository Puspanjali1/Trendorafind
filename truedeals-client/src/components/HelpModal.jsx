import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import { api } from '../lib/api.js';

const EMPTY_FORM = { customerName: '', mobileNumber: '', message: '' };

export default function HelpModal({ open, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function validate() {
    const found = {};
    if (form.customerName.trim().length < 2) found.customerName = 'Enter your name';
    if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim())) {
      found.mobileNumber = 'Enter a valid 10-digit mobile number';
    }
    if (form.message.trim().length < 5) found.message = 'Please write a little more detail';
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const data = await api('/help', {
        method: 'POST',
        body: {
          customerName: form.customerName.trim(),
          mobileNumber: form.mobileNumber.trim(),
          message: form.message.trim(),
        },
      });
      toast.success(data.message);
      setForm(EMPTY_FORM);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Help">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-neutral-600">
          Ask us a question about an order or a product. Use the mobile number you ordered with.
        </p>

        <Field label="Your name" error={errors.customerName}>
          <input className="input" value={form.customerName} onChange={setField('customerName')} />
        </Field>

        <Field label="Registered mobile number" error={errors.mobileNumber}>
          <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={setField('mobileNumber')} />
        </Field>

        <Field label="Your question" error={errors.message}>
          <textarea className="input min-h-[120px]" value={form.message} onChange={setField('message')} />
        </Field>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Sending…' : 'Submit question'}
        </button>
      </form>
    </Modal>
  );
}
