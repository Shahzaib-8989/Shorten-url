import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusIcon, 
  LinkIcon, 
  EyeIcon, 
  PencilIcon, 
  TrashIcon,
  ChartBarIcon,
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';
import { useUrls } from '../../context/UrlContext';
import LoadingSpinner from '../ui/LoadingSpinner';
import Modal from '../ui/Modal';
import toast from 'react-hot-toast';

const UrlList = () => {
  const navigate = useNavigate();
  const { urls, fetchUrls, deleteUrl, isLoading } = useUrls();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  useEffect(() => {
    fetchUrls({
      page,
      limit,
      sortBy,
      sortOrder,
      search: searchTerm
    });
  }, [page, limit, sortBy, sortOrder, searchTerm]);

  const handleCopyUrl = async (shortCode) => {
    const shortUrl = `http://localhost:5001/${shortCode}`;
    try {
      await navigator.clipboard.writeText(shortUrl);
      toast.success('Short URL copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy URL');
    }
  };

  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, url: null });

  const handleDeleteUrl = async (urlId, title) => {
    setDeleteConfirm({ show: true, url: { id: urlId, title } });
  };

  const confirmDelete = async () => {
    try {
      await deleteUrl(deleteConfirm.url.id);
      toast.success('URL deleted successfully');
      fetchUrls({ page, limit, sortBy, sortOrder, search: searchTerm });
      setDeleteConfirm({ show: false, url: null });
    } catch (error) {
      toast.error('Failed to delete URL');
      setDeleteConfirm({ show: false, url: null });
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredUrls = urls.filter(url => 
    url.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    url.originalUrl?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    url.shortCode?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading && page === 1) {
    return <LoadingSpinner size="large" text="Loading URLs..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">URL Management</h1>
          <p className="text-gray-600 mt-1">
            Manage all your shortened URLs here.
          </p>
        </div>
        <Link
          to="/dashboard/urls/new"
          className="btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Create New URL
        </Link>
      </div>

      {/* Search and Filter */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search URLs by title, original URL, or short code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field"
            >
              <option value="createdAt">Date Created</option>
              <option value="clicks">Click Count</option>
              <option value="lastClicked">Last Clicked</option>
              <option value="title">Title</option>
            </select>
            
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="input-field"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>
      </div>

      {/* URLs List */}
      <div className="space-y-4">
        {filteredUrls.length === 0 ? (
          <div className="card text-center py-12">
            <LinkIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">No URLs found</h3>
            <p className="mt-2 text-gray-600">
              {searchTerm ? 'No URLs match your search criteria.' : "You haven't created any short URLs yet."}
            </p>
            <Link
              to="/dashboard/urls/new"
              className="mt-4 btn-primary inline-flex items-center"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Your First URL
            </Link>
          </div>
        ) : (
          filteredUrls.map((url) => (
            <div key={url._id || url.id} className="card-hover">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  {/* Title and Short URL */}
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-medium text-gray-900 truncate">
                      {url.title || 'Untitled'}
                    </h3>
                    {url.tags && url.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {url.tags.slice(0, 2).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-800"
                          >
                            {tag}
                          </span>
                        ))}
                        {url.tags.length > 2 && (
                          <span className="text-xs text-gray-500">+{url.tags.length - 2} more</span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Short URL */}
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm font-mono text-primary-600 bg-primary-50 px-2 py-1 rounded">
                      localhost:5001/{url.shortCode}
                    </span>
                    <button
                      onClick={() => handleCopyUrl(url.shortCode)}
                      className="text-gray-400 hover:text-gray-600"
                      title="Copy short URL"
                    >
                      <ClipboardDocumentIcon className="h-4 w-4" />
                    </button>
                  </div>
                  
                  {/* Original URL */}
                  <p className="text-sm text-gray-600 truncate mb-2">
                    <span className="font-medium">Original:</span> {url.originalUrl}
                  </p>
                  
                  {/* Description */}
                  {url.description && (
                    <p className="text-sm text-gray-600 mb-2">
                      {url.description}
                    </p>
                  )}
                  
                  {/* Stats and Date */}
                  <div className="flex items-center space-x-4 text-xs text-gray-500">
                    <span className="flex items-center">
                      <ChartBarIcon className="h-3 w-3 mr-1" />
                      {url.clicks || 0} clicks
                    </span>
                    <span>Created {formatDate(url.createdAt)}</span>
                    {url.expiryDate && (
                      <span className="text-orange-600">
                        Expires {formatDate(url.expiryDate)}
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  <a
                    href={`http://localhost:5001/${url.shortCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-600"
                    title="Open short URL"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </a>
                  
                  <Link
                    to={`/dashboard/urls/${url._id || url.id}/analytics`}
                    className="text-gray-400 hover:text-primary-600"
                    title="View analytics"
                  >
                    <ChartBarIcon className="h-4 w-4" />
                  </Link>
                  
                  <Link
                    to={`/dashboard/urls/${url._id || url.id}/edit`}
                    className="text-gray-400 hover:text-blue-600"
                    title="Edit URL"
                  >
                    <PencilIcon className="h-4 w-4" />
                  </Link>
                  
                  <button
                    onClick={() => handleDeleteUrl(url._id || url.id, url.title)}
                    className="text-gray-400 hover:text-red-600"
                    title="Delete URL"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {filteredUrls.length > 0 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(page + 1)}
              disabled={filteredUrls.length < limit}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </div>
          
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing page <span className="font-medium">{page}</span> of URLs
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={filteredUrls.length < limit}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteConfirm.show}
        onClose={() => setDeleteConfirm({ show: false, url: null })}
        title="Delete URL"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete "{deleteConfirm.url?.title || 'this URL'}"?
          </p>
          <p className="text-sm text-gray-500">
            This action cannot be undone. All analytics data for this URL will be permanently lost.
          </p>
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setDeleteConfirm({ show: false, url: null })}
              className="btn-outline"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors duration-200"
            >
              Delete URL
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UrlList;
