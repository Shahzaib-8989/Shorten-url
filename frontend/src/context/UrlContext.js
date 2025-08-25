import React, { createContext, useContext, useReducer } from 'react';
import { urlAPI } from '../services/api';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  urls: [],
  currentUrl: null,
  analytics: null,
  pagination: {
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
  },
  filters: {
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    minClicks: 0,
    maxClicks: null,
    tags: '',
  },
  isLoading: false,
  error: null,
};

// Action types
const ActionTypes = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_URLS: 'SET_URLS',
  ADD_URL: 'ADD_URL',
  UPDATE_URL: 'UPDATE_URL',
  DELETE_URL: 'DELETE_URL',
  SET_CURRENT_URL: 'SET_CURRENT_URL',
  SET_ANALYTICS: 'SET_ANALYTICS',
  SET_FILTERS: 'SET_FILTERS',
  RESET_STATE: 'RESET_STATE',
};

// Reducer
const urlReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };

    case ActionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };

    case ActionTypes.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    case ActionTypes.SET_URLS:
      return {
        ...state,
        urls: action.payload.urls,
        pagination: action.payload.pagination,
        isLoading: false,
        error: null,
      };

    case ActionTypes.ADD_URL:
      return {
        ...state,
        urls: [action.payload, ...state.urls],
        pagination: {
          ...state.pagination,
          totalCount: state.pagination.totalCount + 1,
        },
      };

    case ActionTypes.UPDATE_URL:
      return {
        ...state,
        urls: state.urls.map(url =>
          url.id === action.payload.id ? action.payload : url
        ),
        currentUrl: state.currentUrl?.id === action.payload.id ? action.payload : state.currentUrl,
      };

    case ActionTypes.DELETE_URL:
      return {
        ...state,
        urls: state.urls.filter(url => url.id !== action.payload),
        pagination: {
          ...state.pagination,
          totalCount: Math.max(0, state.pagination.totalCount - 1),
        },
        currentUrl: state.currentUrl?.id === action.payload ? null : state.currentUrl,
      };

    case ActionTypes.SET_CURRENT_URL:
      return {
        ...state,
        currentUrl: action.payload,
      };

    case ActionTypes.SET_ANALYTICS:
      return {
        ...state,
        analytics: action.payload,
        isLoading: false,
        error: null,
      };

    case ActionTypes.SET_FILTERS:
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };

    case ActionTypes.RESET_STATE:
      return initialState;

    default:
      return state;
  }
};

// Create context
const UrlContext = createContext();

// URL provider component
export const UrlProvider = ({ children }) => {
  const [state, dispatch] = useReducer(urlReducer, initialState);

  // Fetch user URLs
  const fetchUrls = async (params = {}) => {
    dispatch({ type: ActionTypes.SET_LOADING, payload: true });
    
    try {
      const queryParams = {
        ...state.filters,
        ...params,
      };
      
      const response = await urlAPI.getUserUrls(queryParams);
      const { urls, pagination } = response.data.data;
      
      dispatch({
        type: ActionTypes.SET_URLS,
        payload: { urls, pagination },
      });
      
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch URLs';
      dispatch({
        type: ActionTypes.SET_ERROR,
        payload: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  };

  // Create new short URL
  const createUrl = async (urlData) => {
    dispatch({ type: ActionTypes.SET_LOADING, payload: true });
    
    try {
      const response = await urlAPI.createShortUrl(urlData);
      const { url } = response.data.data;
      
      dispatch({ type: ActionTypes.ADD_URL, payload: url });
      dispatch({ type: ActionTypes.SET_LOADING, payload: false });
      
      toast.success('URL shortened successfully!');
      return { success: true, url };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to create short URL';
      dispatch({
        type: ActionTypes.SET_ERROR,
        payload: errorMessage,
      });
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Update URL
  const updateUrl = async (urlId, urlData) => {
    try {
      const response = await urlAPI.updateUrl(urlId, urlData);
      const { url } = response.data.data;
      
      dispatch({ type: ActionTypes.UPDATE_URL, payload: url });
      
      toast.success('URL updated successfully!');
      return { success: true, url };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to update URL';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Delete URL
  const deleteUrl = async (urlId) => {
    try {
      await urlAPI.deleteUrl(urlId);
      
      dispatch({ type: ActionTypes.DELETE_URL, payload: urlId });
      
      toast.success('URL deleted successfully!');
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to delete URL';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Fetch URL analytics
  const fetchAnalytics = async (urlId) => {
    dispatch({ type: ActionTypes.SET_LOADING, payload: true });
    
    try {
      const response = await urlAPI.getUrlAnalytics(urlId);
      const analytics = response.data.data;
      
      dispatch({ type: ActionTypes.SET_ANALYTICS, payload: analytics });
      
      return { success: true, analytics };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch analytics';
      dispatch({
        type: ActionTypes.SET_ERROR,
        payload: errorMessage,
      });
      return { success: false, error: errorMessage };
    }
  };

  // Set current URL
  const setCurrentUrl = (url) => {
    dispatch({ type: ActionTypes.SET_CURRENT_URL, payload: url });
  };

  // Update filters
  const setFilters = (filters) => {
    dispatch({ type: ActionTypes.SET_FILTERS, payload: filters });
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: ActionTypes.CLEAR_ERROR });
  };

  // Reset state (useful for logout)
  const resetState = () => {
    dispatch({ type: ActionTypes.RESET_STATE });
  };

  // Search URLs
  const searchUrls = async (searchTerm) => {
    await fetchUrls({ search: searchTerm, page: 1 });
  };

  // Filter URLs by clicks
  const filterByClicks = async (minClicks, maxClicks) => {
    await fetchUrls({ minClicks, maxClicks, page: 1 });
  };

  // Sort URLs
  const sortUrls = async (sortBy, sortOrder) => {
    await fetchUrls({ sortBy, sortOrder, page: 1 });
  };

  // Context value
  const value = {
    ...state,
    fetchUrls,
    createUrl,
    updateUrl,
    deleteUrl,
    fetchAnalytics,
    setCurrentUrl,
    setFilters,
    clearError,
    resetState,
    searchUrls,
    filterByClicks,
    sortUrls,
  };

  return (
    <UrlContext.Provider value={value}>
      {children}
    </UrlContext.Provider>
  );
};

// Custom hook to use URL context
export const useUrls = () => {
  const context = useContext(UrlContext);
  if (!context) {
    throw new Error('useUrls must be used within a UrlProvider');
  }
  return context;
};

export default UrlContext;
