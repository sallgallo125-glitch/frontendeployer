import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface InteractiveFormProps {
  onSubmit: (data: any) => void;
  fields: {
    name: string;
    type: 'text' | 'email' | 'tel';
    placeholder: string;
    required?: boolean;
  }[];
  submitText: string;
  className?: string;
}

export function InteractiveForm({
  onSubmit,
  fields,
  submitText,
  className = '',
}: InteractiveFormProps) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));

    onSubmit(formData);
    setIsSubmitting(false);
    setSubmitSuccess(true);

    // Reset success message after 3 seconds
    setTimeout(() => setSubmitSuccess(false), 3000);
  };

  return (
    <motion.form
      className={`interactive-form ${className}`}
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {fields.map((field) => (
        <div key={field.name} className="form-group">
          <label htmlFor={field.name} className="form-label">
            {field.placeholder}
            {field.required && <span className="required">*</span>}
          </label>
          <input
            type={field.type}
            id={field.name}
            name={field.name}
            placeholder={field.placeholder}
            required={field.required}
            value={formData[field.name] || ''}
            onChange={handleChange}
            className="form-input"
          />
        </div>
      ))}

      <motion.button
        type="submit"
        className="form-submit"
        disabled={isSubmitting}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {isSubmitting ? (
          <span className="loading-spinner-inline">⏳</span>
        ) : submitSuccess ? (
          <span>✓ Envoyé !</span>
        ) : (
          submitText
        )}
      </motion.button>

      {submitSuccess && (
        <motion.div
          className="form-success"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          ✓ Votre message a été envoyé avec succès !
        </motion.div>
      )}
    </motion.form>
  );
}