import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusIcon, LinkIcon, GlobeAltIcon, TagIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { useUrls } from '../../context/UrlContext';
import toast from 'react-hot-toast';

const CreateUrlForm = () => {
  const navigate = useNavigate();
  const { createUrl, isLoading } = useUrls();
  
  const [formData, setFormData] = useState({
    originalUrl: '',
    customCode: '',
    title: '',
    description: '',
    expiryDate: '',
    tags: []
  });
  
  const [newTag, setNewTag] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.originalUrl) {
      toast.error('Please enter a URL to shorten');
      return;
    }

    try {
      const result = await createUrl({
        originalUrl: formData.originalUrl,
        customCode: formData.customCode || undefined,
        title: formData.title || undefined,
        description: formData.description || undefined,
        expiryDate: formData.expiryDate || undefined,
        tags: formData.tags.length > 0 ? formData.tags : undefined
      });
      
      if (result.success) {
        toast.success('Short URL created successfully!');
        navigate('/dashboard/urls');
      }
    } catch (error) {
      toast.error(error.message || 'Failed to create short URL');
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create Short URL</h1>
        <p className="text-gray-600 mt-2">
          Transform your long URLs into short, shareable links with optional customization.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Original URL */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <LinkIcon className="h-5 w-5 mr-2 text-primary-600" />
            URL to Shorten
          </h3>
          
          <div>
            <label htmlFor="originalUrl" className="block text-sm font-medium text-gray-700 mb-2">
              Original URL *
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <GlobeAltIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="url"
                id="originalUrl"
                name="originalUrl"
                value={formData.originalUrl}
                onChange={handleChange}
                placeholder="https://example.com/very-long-url"
                className="input-field pl-10"
                required
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter the full URL you want to shorten (including http:// or https://)
            </p>
          </div>
        </div>

        {/* Customization Options */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Customization (Optional)
          </h3>
          
          <div className="space-y-4">
            {/* Custom Short Code */}
            <div>
              <label htmlFor="customCode" className="block text-sm font-medium text-gray-700 mb-2">
                Custom Short Code
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                  localhost:5001/
                </span>
                <input
                  type="text"
                  id="customCode"
                  name="customCode"
                  value={formData.customCode}
                  onChange={handleChange}
                  placeholder="my-link"
                  className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-lg border border-gray-300 focus:ring-primary-500 focus:border-primary-500"
                  pattern="[a-zA-Z0-9_-]+"
                  title="Only letters, numbers, hyphens, and underscores allowed"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Leave empty for auto-generated code. 4-10 characters, letters, numbers, hyphens, and underscores only.
              </p>
            </div>

            {/* Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="My Awesome Link"
                className="input-field"
                maxLength={200}
              />
              <p className="text-xs text-gray-500 mt-1">
                A descriptive title for your short URL
              </p>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief description of what this link leads to..."
                rows={3}
                className="input-field resize-none"
                maxLength={500}
              />
              <p className="text-xs text-gray-500 mt-1">
                Optional description to help you remember what this link is for
              </p>
            </div>

            {/* Expiry Date */}
            <div>
              <label htmlFor="expiryDate" className="block text-sm font-medium text-gray-700 mb-2">
                Expiry Date
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <CalendarIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="datetime-local"
                  id="expiryDate"
                  name="expiryDate"
                  value={formData.expiryDate}
                  onChange={handleChange}
                  className="input-field pl-10"
                  min={new Date().toISOString().slice(0, 16)}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Leave empty for permanent link. Link will stop working after this date.
              </p>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <TagIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Add a tag"
                      className="input-field pl-10"
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      maxLength={50}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addTag}
                    className="btn-secondary"
                    disabled={!newTag.trim()}
                  >
                    Add
                  </button>
                </div>
                
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="ml-1.5 text-primary-600 hover:text-primary-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Add tags to organize and categorize your links
              </p>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => navigate('/dashboard/urls')}
            className="btn-outline"
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading || !formData.originalUrl}
            className="btn-primary flex items-center"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating...
              </>
            ) : (
              <>
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Short URL
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateUrlForm;
