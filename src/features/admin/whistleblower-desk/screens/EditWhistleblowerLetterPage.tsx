import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { WhistleblowerLetterForm } from '../components/WhistleblowerLetterForm';
import { whistleblowerLettersService } from '../services/whistleblowerLettersService';
import type {
  WhistleblowerLetterFormState,
  WhistleblowerLetterItem,
} from '../types/whistleblowerLetter.types';

export const EditWhistleblowerLetterPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [letter, setLetter] = useState<WhistleblowerLetterItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    whistleblowerLettersService
      .getById(id)
      .then((data) => {
        if (active) setLetter(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div style={{ padding: '40px', color: '#64748B' }}>Loading letter...</div>;
  }

  if (!letter) {
    return <div style={{ padding: '40px', color: '#64748B' }}>Letter not found.</div>;
  }

  const initialState: WhistleblowerLetterFormState = {
    title: letter.title,
    reference_number: letter.reference_number || '',
    short_description: letter.short_description,
    content: letter.content || '',
    pdf_url: letter.pdf_url || null,
    pdf_filename: letter.pdf_filename || null,
    status: letter.status,
    published_at: letter.published_at
      ? new Date(letter.published_at).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };

  return (
    <WhistleblowerLetterForm
      mode="edit"
      initialState={initialState}
      isSubmitting={isSubmitting}
      onBack={() => navigate('/admin/whistleblower-desk')}
      onSubmit={async (form) => {
        setIsSubmitting(true);
        try {
          await whistleblowerLettersService.update(letter.id, form);
          navigate('/admin/whistleblower-desk');
        } finally {
          setIsSubmitting(false);
        }
      }}
    />
  );
};
