import { apiClient, getAuthToken } from '../../../api';
import type {
  AboutVideoData,
  HeroSlide,
  HomeBlogItem,
  HomeEvent,
  HomeNewsItem,
  ImpactStats,
} from '../types/userHome.types';
import {
  DEFAULT_ABOUT_VIDEO,
  DEFAULT_HERO_SLIDES,
  DEFAULT_IMPACT_STATS,
} from '../data/userDashboardData';
import { eventsStore } from '../../admin/events/store/eventsStore';
import { newsStore } from '../../admin/news/store/newsStore';
import { blogsStore } from '../../admin/blogs/store/blogsStore';
import { filterEventsForRole, filterNewsForRole, filterBlogsForRole } from '@/features/content';

export const userHomeService = {
  fetchUpcomingEvents: async (): Promise<HomeEvent[]> => {
    try {
      await eventsStore.fetchEvents();
      const local = filterEventsForRole(eventsStore.getAllEvents(), 'USER');
      if (local && local.length > 0) {
        return local.slice(0, 6).map((item, idx) => {
          const d = item.startAt ? new Date(item.startAt) : new Date();
          return {
            id: item.id || `event-${idx}`,
            title: item.title,
            day: !isNaN(d.getTime()) ? String(d.getDate()).padStart(2, '0') : '--',
            month: !isNaN(d.getTime()) ? d.toLocaleString('en-US', { month: 'short' }).toUpperCase() : 'TBA',
            location: item.location || 'HRSJM Community Center',
            imageAssetName: 'home/events/rights-workshop.png',
            imageUrl: item.coverImageUrl || '/assets/images/event-legal-awareness.jpg',
          };
        });
      }
    } catch {
      // Fallback to direct API fetch
    }

    try {
      const response = await apiClient.get<any>('/events?status=UPCOMING&limit=20');
      const eventsList =
        (Array.isArray(response) ? response : null) ||
        response?.items ||
        response?.events ||
        response?.data?.items ||
        response?.data ||
        [];
      if (Array.isArray(eventsList)) {
        const normalized = eventsList.map((item: any) => ({
          ...item,
          isEnabled: item.isEnabled ?? item.is_enabled ?? true,
          targetAudience: item.targetAudience ?? item.target_audience ?? item.visibility ?? 'ALL',
          status: String(item.status || 'UPCOMING').toUpperCase(),
        }));
        const authorizedEvents = filterEventsForRole(normalized, 'USER');
        return authorizedEvents.map((item: any, idx: number) => {
          let day = '--';
          let month = 'TBA';
          const dateField = item.start_at || item.startAt || item.date || item.start_date;
          if (dateField) {
            try {
              const d = new Date(dateField);
              if (!isNaN(d.getTime())) {
                day = String(d.getDate()).padStart(2, '0');
                month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
              }
            } catch {
              // fallback
            }
          }
          return {
            id: item.id || `event-${idx}`,
            title: item.title,
            day,
            month,
            location: item.location || 'HRSJM Community Center',
            imageAssetName: 'home/events/rights-workshop.png',
            imageUrl: item.cover_image_url || item.coverImageUrl || item.imageUrl || '/assets/images/event-legal-awareness.jpg',
          };
        });
      }
    } catch {
      // ignore
    }

    return [];
  },

  fetchLatestNews: async (): Promise<HomeNewsItem[]> => {
    try {
      await newsStore.fetchNews();
      const local = filterNewsForRole(newsStore.getAllNews(), 'USER');
      if (local && local.length > 0) {
        return local.slice(0, 4).map((item, idx) => ({
          id: item.id || `news-${idx}`,
          category: (item.category || 'LEGAL RIGHTS').toUpperCase(),
          title: item.title,
          date: item.date || 'Recent',
          imageAssetName: 'home/news/legal-awareness.png',
          imageUrl: item.thumbnailUrl || '/assets/images/contact-hero-building.jpg',
          article: item,
        }));
      }
    } catch {
      // Fallback to direct API fetch
    }

    try {
      const response = await apiClient.get<any>('/news?status=PUBLISHED&limit=10');
      const newsList = response?.news || response?.items || response?.data || response;
      if (Array.isArray(newsList)) {
        const normalized = newsList.map((item: any) => ({
          ...item,
          status: String(item.status || 'PUBLISHED').toUpperCase(),
          targetAudience: item.targetAudience ?? item.target_audience ?? item.visibility ?? 'ALL',
        }));
        const authorizedNews = filterNewsForRole(normalized, 'USER');
        return authorizedNews.slice(0, 4).map((item: any, idx: number) => {
          let formattedDate = 'Recent';
          if (item.publishedAt || item.published_at || item.createdAt || item.created_at) {
            try {
              const d = new Date(item.publishedAt || item.published_at || item.createdAt || item.created_at);
              if (!isNaN(d.getTime())) {
                formattedDate = d.toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
              }
            } catch {
              // fallback
            }
          }
          return {
            id: item.id || `news-${idx}`,
            category: (item.category || 'LEGAL RIGHTS').toUpperCase(),
            title: item.title,
            date: formattedDate,
            imageAssetName: 'home/news/legal-awareness.png',
            imageUrl: item.thumbnailUrl || item.thumbnail_url || item.imageUrl || '/assets/images/contact-hero-building.jpg',
            article: item,
          };
        });
      }
    } catch {
      // ignore
    }

    return [];
  },

  fetchPublishedBlogs: async (): Promise<HomeBlogItem[]> => {
    try {
      await blogsStore.fetchBlogs();
      const local = filterBlogsForRole(blogsStore.getAllBlogs(), 'USER');
      if (local && local.length > 0) {
        return local.slice(0, 4).map((item, idx) => ({
          id: item.id || `blog-${idx}`,
          title: item.title,
          excerpt: item.excerpt || 'Empowering citizens with legal literacy and constitutional rights awareness.',
          category: (item.category || 'ARTICLE').toUpperCase(),
          date: item.date || 'Recent',
          author: item.author || 'HRSJM Editorial',
          thumbnailUrl: item.thumbnailUrl || '/assets/images/article-rights-book.jpg',
          article: item,
        }));
      }
    } catch {
      // Fallback to direct API fetch
    }

    try {
      const response = await apiClient.get<any>('/blogs?status=PUBLISHED&limit=10');
      const blogList = response?.blogs || response?.items || response?.data || response;
      if (Array.isArray(blogList)) {
        const normalized = blogList.map((item: any) => ({
          ...item,
          status: String(item.status || 'PUBLISHED').toUpperCase(),
          targetAudience: item.targetAudience ?? item.target_audience ?? item.visibility ?? 'ALL',
        }));
        const authorizedBlogs = filterBlogsForRole(normalized, 'USER');
        return authorizedBlogs.map((item: any, idx: number) => {
          let formattedDate = 'Recent';
          if (item.published_at || item.publishedAt || item.createdAt || item.created_at) {
            try {
              const d = new Date(item.published_at || item.publishedAt || item.createdAt || item.created_at);
              if (!isNaN(d.getTime())) {
                formattedDate = d.toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
              }
            } catch {
              // fallback
            }
          }
          return {
            id: item.id || `blog-${idx}`,
            title: item.title,
            excerpt: item.excerpt || 'Empowering citizens with legal literacy and constitutional rights awareness.',
            category: (item.category || 'ARTICLE').toUpperCase(),
            date: formattedDate,
            author: item.author || 'HRSJM Editorial',
            thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || '/assets/images/article-rights-book.jpg',
            article: item,
          };
        });
      }
    } catch {
      // ignore
    }

    return [];
  },

  fetchHeroSlides: async (): Promise<HeroSlide[]> => {
    return DEFAULT_HERO_SLIDES;
  },

  fetchAboutVideo: async (): Promise<AboutVideoData> => {
    return DEFAULT_ABOUT_VIDEO;
  },

  getImpactStats: (): ImpactStats => {
    return DEFAULT_IMPACT_STATS;
  },

  fetchImpactStats: async (): Promise<ImpactStats> => {
    if (getAuthToken()) {
      try {
        const res = await apiClient.get<any>('/auth/me/impact');
        const data = res?.data || res;
        if (data && typeof data === 'object') {
          return {
            members: Number(data.members ?? data.totalMembers ?? data.activeMembers ?? DEFAULT_IMPACT_STATS.members),
            complaintsHandled: Number(
              data.complaintsHandled ??
                data.complaintsSubmitted ??
                data.totalComplaints ??
                DEFAULT_IMPACT_STATS.complaintsHandled,
            ),
            casesResolved: Number(
              data.casesResolved ??
                data.resolvedCases ??
                data.resolvedComplaints ??
                data.complaintsResolved ??
                DEFAULT_IMPACT_STATS.casesResolved,
            ),
          };
        }
      } catch {
        // Fallback to platform impact defaults
      }
    }
    return DEFAULT_IMPACT_STATS;
  },
};

