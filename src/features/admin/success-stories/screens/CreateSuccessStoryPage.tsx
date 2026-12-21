import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SuccessStoryForm } from '../components/SuccessStoryForm';
import { successStoriesService } from '../services/successStoriesService';
import type { SuccessStoryFormState } from '../types/successStory.types';

export const CreateSuccessStoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState: SuccessStoryFormState = {
    beneficiary_name: '',
    is_anonymous: false,
    photograph_url: null,
    story_title: '',
    location: '',
    short_testimonial: '',
    full_story_content: '',
    problem_faced: '',
    hrsjm_support: '',
    positive_changes: '',
    consent_confirmed: false,
    status: 'DRAFT',
    is_featured: false,
    display_order: 0,
    published_at: new Date().toISOString().split('T')[0],
  };

  return (
    <SuccessStoryForm
      mode="create"
      initialState={initialState}
      isSubmitting={isSubmitting}
      onBack={() => navigate('/admin/success-stories')}
      onSubmit={async (form) => {
        setIsSubmitting(true);
        try {
          await successStoriesService.create(form);
          navigate('/admin/success-stories');
        } finally {
          setIsSubmitting(false);
        }
      }}
    />
  );
};
