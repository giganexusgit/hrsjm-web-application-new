import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WhistleblowerLetterForm } from '../components/WhistleblowerLetterForm';
import { whistleblowerLettersService } from '../services/whistleblowerLettersService';
import type { WhistleblowerLetterFormState } from '../types/whistleblowerLetter.types';

export const CreateWhistleblowerLetterPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState: WhistleblowerLetterFormState = {
    title: '',
    reference_number: '',
    short_description: '',
    content: '',
    pdf_url: null,
    pdf_filename: null,
    status: 'DRAFT',
    published_at: new Date().toISOString().split('T')[0],
  };

  return (
    <WhistleblowerLetterForm
      mode="create"
      initialState={initialState}
      isSubmitting={isSubmitting}
      onBack={() => navigate('/admin/whistleblower-desk')}
      onSubmit={async (form) => {
        setIsSubmitting(true);
        try {
          await whistleblowerLettersService.create(form);
          navigate('/admin/whistleblower-desk');
        } finally {
          setIsSubmitting(false);
        }
      }}
    />
  );
};
