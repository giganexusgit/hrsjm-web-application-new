import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SuccessStoryForm } from '../components/SuccessStoryForm';
import { successStoriesService } from '../services/successStoriesService';
import type {
  SuccessStoryFormState,
  SuccessStoryItem,
} from '../types/successStory.types';

export const EditSuccessStoryPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [story, setStory] = useState<SuccessStoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    successStoriesService
      .getById(id)
      .then((data) => {
        if (active) setStory(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div style={{ padding: '40px', color: '#64748B' }}>Loading story...</div>;
  }

  if (!story) {
    return (
      <div style={{ padding: '40px', color: '#64748B' }}>
        Success story not found.
      </div>
    );
  }

  const initialState: SuccessStoryFormState = {
    beneficiary_name: story.beneficiary_name || '',
    is_anonymous: Boolean(story.is_anonymous),
    photograph_url: story.photograph_url || null,
    story_title: story.story_title,
    location: story.location || '',
    short_testimonial: story.short_testimonial,
    full_story_content: story.full_story_content || '',
    problem_faced: story.problem_faced || '',
    hrsjm_support: story.hrsjm_support || '',
    positive_changes: story.positive_changes || '',
    consent_confirmed: Boolean(story.consent_confirmed),
    status: story.status,
    is_featured: Boolean(story.is_featured),
    display_order: story.display_order ?? 0,
    published_at: story.published_at
      ? new Date(story.published_at).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };

  return (
    <SuccessStoryForm
      mode="edit"
      initialState={initialState}
      isSubmitting={isSubmitting}
      onBack={() => navigate('/admin/success-stories')}
      onSubmit={async (form) => {
        setIsSubmitting(true);
        try {
          await successStoriesService.update(story.id, form);
          navigate('/admin/success-stories');
        } finally {
          setIsSubmitting(false);
        }
      }}
    />
  );
};
