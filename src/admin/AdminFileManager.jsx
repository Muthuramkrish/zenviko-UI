import React, { useState, useEffect, useRef } from "react";
import {
  Folder,
  FolderPlus,
  Upload,
  Trash2,
  Image,
  File,
  Home,
  ChevronRight,
  Search,
  Grid3x3,
  List,
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  UploadCloud,
  CheckCircle,
  AlertCircle,
  FolderInput,
  CheckSquare,
  Download,
  Edit2,
  Link as LinkIcon,
  Check,
  Clipboard,
  RefreshCw,
  Plus,
  Cloud,
  Database
} from "lucide-react";
import {
  createFolder,
  uploadMultipleFiles,
  getFiles,
  deleteFile,
  deleteFolder,
  getAllFolders,
  deleteMultipleItems,
  renameItem,
  downloadItems,
  getImageUrl,
  importToMongoDB,
  getCollections
} from "../api/file";
import ConfirmationModal from "../components/ConfirmationModal";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";



const getUniqueName = (name, existingNames) => {
  let newName = name;
  let counter = 1;
  const extIndex = name.lastIndexOf('.');
  const baseName = extIndex !== -1 ? name.substring(0, extIndex) : name;
  const ext = extIndex !== -1 ? name.substring(extIndex) : '';

  while (existingNames.has(newName)) {
    newName = `${baseName} (${counter})${ext}`;
    counter++;
  }
  return newName;
};

const formatDate = (date) => {
  if (!date) return '—';
  try {
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return '—';
    return dateObj.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (err) {
    return '—';
  }
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

const DuplicateHandlerModal = ({ isOpen, onClose, duplicates, onAction }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 text-amber-600 mb-2">
            <AlertCircle className="w-6 h-6" />
            <h3 className="text-lg font-bold text-gray-900">
              {duplicates.length > 1 ? `${duplicates.length} Items Conflict` : 'Item Exists'}
            </h3>
          </div>
          <p className="text-gray-600">
            The following items already exist in the destination.
          </p>
        </div>

        <div className="p-4 max-h-60 overflow-y-auto bg-gray-50 border-y border-gray-100">
          <ul className="space-y-2">
            {duplicates.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
                {d.type === 'folder' ? <Folder className="w-4 h-4 text-blue-500" /> : <File className="w-4 h-4 text-gray-500" />}
                <span className="truncate">{d.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 sm:p-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3 bg-white">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={() => onAction('skip')}
            className="w-full sm:w-auto px-4 py-2 border border-primary-600 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors font-medium"
          >
            Skip Existing
          </button>
          <button
            onClick={() => onAction('keep')}
            className="w-full sm:w-auto px-4 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg shadow-lg shadow-primary-600/20 transition-all font-medium"
          >
            Rename & Create (1)
          </button>
        </div>
      </div>
    </div>
  );
};

const MongoImportModal = ({ isOpen, onClose, files, onImport, uploading }) => {
  const [collectionName, setCollectionName] = useState("");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-primary-900 text-white">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Database className="w-5 h-5" />
            Import to MongoDB
          </h3>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selected Files ({files.length})
            </label>
            <div className="bg-slate-50 rounded-lg p-3 max-h-32 overflow-y-auto border border-slate-200">
              {files.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-slate-700 py-1">
                  <File className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{f.name}</span>
                  <span className="text-xs text-slate-400 ml-auto">
                    {(f.size / 1024).toFixed(1)} KB
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Collection Name (Optional)
            </label>
            <input
              type="text"
              value={collectionName}
              onChange={(e) => setCollectionName(e.target.value)}
              placeholder="Leave empty to use filename as collection"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
            />
            <p className="text-xs text-slate-500 mt-1">
              If empty, each file will be imported into a collection named after the file.
            </p>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={uploading}
            className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onImport(collectionName)}
            disabled={uploading}
            className="px-4 py-2 bg-primary-600 text-white hover:bg-primary-700 rounded-lg shadow-lg shadow-primary-600/20 transition-all font-medium flex items-center gap-2 disabled:opacity-50"
          >
            {uploading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Import Data
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const getErrorMessage = (error) => {
  if (error.response) {
    // Server responded with error
    return error.response.data?.error || error.response.data?.message || 'Server error occurred';
  } else if (error.request) {
    // Request made but no response
    return 'No response from server. Please check your connection.';
  } else {
    // Something else happened
    return error.message || 'An unexpected error occurred';
  }
};

const FileManager = () => {
  const [folderStack, setFolderStack] = useState(["root"]);
  const [newFolderName, setNewFolderName] = useState("");
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [allFolders, setAllFolders] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [operationProgress, setOperationProgress] = useState({ show: false, current: 0, total: 0, operation: '' });
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [storageType, setStorageType] = useState('cloudinary'); // 'cloudinary' | 'mongodb'

  // Mongo Import State
  const [mongoImportFiles, setMongoImportFiles] = useState([]);
  const [showMongoImportModal, setShowMongoImportModal] = useState(false);
  const [collections, setCollections] = useState([]);
  const [loadingCollections, setLoadingCollections] = useState(false);

  // Duplicate handling state
  const [duplicateModal, setDuplicateModal] = useState({
    isOpen: false,
    duplicates: [],
    actionContext: null
  });

  const getNextName = (name) => {
    const parts = name.split('.');
    if (parts.length > 1) {
      const ext = parts.pop();
      return `${parts.join('.')} (1).${ext}`;
    }
    return `${name} (1)`;
  };

  // Selection state
  const [selectedItems, setSelectedItems] = useState([]);
  const { success, error: toastError } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    type: 'danger',
    confirmText: 'Delete'
  });

  // Rename state
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renamingItem, setRenamingItem] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  // Get URL Modal
  const [showGetUrlModal, setShowGetUrlModal] = useState(false);
  const [urlItem, setUrlItem] = useState(null);
  const [urlWithVersion, setUrlWithVersion] = useState("");
  const [urlWithoutVersion, setUrlWithoutVersion] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Image viewer state
  const [viewingImage, setViewingImage] = useState(null);
  const [imageZoom, setImageZoom] = useState(1);
  const [imageRotation, setImageRotation] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentFolder = folderStack.length === 1 ? "root" : folderStack.slice(1).join("/");

  const fetchFiles = async () => {
    setIsLoading(true);
    try {
      const res = await getFiles(currentFolder);
      if (res.data.success) {
        const allItems = res.data.files || [];
        const folderItems = allItems.filter(f => f.resource_type === "folder");
        const fileItems = allItems.filter(f => f.resource_type !== "folder");

        setFolders(folderItems);
        setFiles(fileItems);
      }
    } catch (err) {
      console.error('Error fetching files:', err);
      toastError(`Failed to fetch files: ${getErrorMessage(err)}`);
      setFolders([]);
      setFiles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllFolders = async () => {
    try {
      const res = await getAllFolders();
      if (res.data.success) {
        setAllFolders(res.data.folders || []);
      }
    } catch (err) {
      console.error('Error fetching all folders:', err);
      setAllFolders([]);
    }
  };

  const fetchCollections = async () => {
    setLoadingCollections(true);
    try {
      const res = await getCollections();
      if (res.data.success) {
        setCollections(res.data.collections);
      }
    } catch (err) {
      console.error("Error fetching collections:", err);
      toastError("Failed to fetch collections");
    } finally {
      setLoadingCollections(false);
    }
  };

  useEffect(() => {
    if (storageType === 'cloudinary') {
      fetchFiles();
      fetchAllFolders();
    } else {
      fetchCollections();
    }
    setSelectedItems([]);
  }, [currentFolder, storageType]);

  const handleCreateFolder = async (nameOverride = null) => {
    const nameToUse = typeof nameOverride === 'string' ? nameOverride : newFolderName;
    if (!nameToUse.trim()) return toastError("Enter folder name");

    // Check for duplicates in current view
    // If nameOverride is provided, we assume we want to check again (recursive safety)
    const duplicate = folders.find(f => f.name === nameToUse);
    if (duplicate) {
      setDuplicateModal({
        isOpen: true,
        duplicates: [{ name: nameToUse, type: 'folder' }],
        actionContext: { type: 'createFolder', payload: { name: nameToUse } } // updated payload structure
      });
      setShowNewFolderModal(false);
      return;
    }

    await executeCreateFolder(nameToUse);
  };

  const executeCreateFolder = async (name) => {
    setIsLoading(true);
    try {
      let fullPath;
      if (currentFolder === 'root') {
        fullPath = name;
      } else {
        fullPath = `${currentFolder}/${name}`;
      }

      await createFolder(fullPath);
      setNewFolderName("");
      setShowNewFolderModal(false);

      setTimeout(() => {
        fetchFiles();
        fetchAllFolders();
      }, 500);

      success(`Folder "${name}" created successfully!`);
    } catch (err) {
      console.error('Error creating folder:', err);
      toastError(`Failed to create folder: ${getErrorMessage(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const enterFolder = (folderName) => {
    setFolderStack((prev) => [...prev, folderName]);
  };

  const navigateToFolder = (index) => {
    setFolderStack((prev) => prev.slice(0, index + 1));
  };

  const navigateToPath = (path) => {
    if (path === 'root') {
      setFolderStack(['root']);
    } else {
      setFolderStack(['root', ...path.split('/')]);
    }
  };

  const toggleSelectItem = (item, event) => {
    event.stopPropagation();

    setSelectedItems(prev => {
      const isSelected = prev.some(i => i.public_id === item.public_id);
      if (isSelected) {
        return prev.filter(i => i.public_id !== item.public_id);
      } else {
        return [...prev, item];
      }
    });
  };

  const selectAll = () => {
    const allItems = [...folders, ...files];
    setSelectedItems(allItems);
  };

  const clearSelection = () => {
    setSelectedItems([]);
  };

  const isItemSelected = (item) => {
    return selectedItems.some(i => i.public_id === item.public_id);
  };


  const handleDeleteSelected = async () => {
    if (selectedItems.length === 0) {
      toastError("Please select items to delete");
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Delete Items',
      message: `Delete ${selectedItems.length} selected item(s)? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Delete',
      onConfirm: async () => {
        setIsLoading(true);
        try {
          const res = await deleteMultipleItems(selectedItems);

          if (res.data.success) {
            success(res.data.message);
            clearSelection();
            fetchFiles();
            fetchAllFolders();
          }
        } catch (err) {
          console.error('Delete error:', err);
          toastError(`Failed to delete items: ${getErrorMessage(err)}`);
        } finally {
          setIsLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleDownloadSelected = async () => {
    if (selectedItems.length === 0) {
      toastError("Please select items to download");
      return;
    }
    setIsLoading(true);

    try {
      const res = await downloadItems(selectedItems);

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;

      const now = new Date();
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');

      let filename;
      if (selectedItems.length === 1 && selectedItems[0].resource_type === 'folder') {
        const folderName = selectedItems[0].public_id.split('/').pop();
        filename = `${folderName}-${dateStr}-${timeStr}.zip`;
      } else if (selectedItems.length === 1) {
        const file = selectedItems[0];
        const fileName = file.public_id.split('/').pop();
        const ext = file.format ? `.${file.format}` : '';
        filename = fileName.includes('.') ? fileName : `${fileName}${ext}`;
      } else {
        filename = `Files-${dateStr}-${timeStr}.zip`;
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      success("Download started successfully");
    } catch (err) {
      console.error('Download error:', err);
      toastError(`Failed to download items: ${getErrorMessage(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const startRename = (item, event) => {
    event.stopPropagation();
    const name = item.public_id.split('/').pop();
    setRenamingItem(item);
    setRenameValue(name);
    setShowRenameModal(true);
  };

  const executeRename = async (overrideName = null) => {
    const finalName = overrideName || renameValue;

    if (!finalName.trim()) {
      toastError("Name cannot be empty");
      return;
    }

    // Check for duplicates
    if (!overrideName) {
      const existingItem = renamingItem.resource_type === 'folder'
        ? folders.find(f => f.name === finalName)
        : files.find(f => f.public_id.split('/').pop() === finalName);

      if (existingItem) {
        setDuplicateModal({
          isOpen: true,
          duplicates: [{ name: finalName, type: renamingItem.resource_type }],
          actionContext: { type: 'rename', payload: { item: renamingItem, newName: finalName } }
        });
        return;
      }
    }

    setIsLoading(true);

    try {
      const itemType = renamingItem.resource_type === 'folder' ? 'folder' : renamingItem.resource_type;
      const res = await renameItem(renamingItem.public_id, finalName, itemType);

      if (res.data.success) {
        success('Item renamed successfully');
        setShowRenameModal(false);
        setRenamingItem(null);
        setRenameValue("");
        fetchFiles();
        fetchAllFolders();
      }
    } catch (err) {
      console.error('Rename error:', err);
      toastError(`Failed to rename item: ${getErrorMessage(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const cancelRename = () => {
    setShowRenameModal(false);
    setRenamingItem(null);
    setRenameValue("");
  };

  const handleGetUrl = async (item, event) => {
    event.stopPropagation();

    if (item.resource_type === 'folder') {
      toastError("URL generation is only available for files");
      return;
    }
    setIsLoading(true);

    try {
      const res = await getImageUrl(item.public_id, true);

      if (res.data.success) {
        setUrlItem(item);
        setUrlWithVersion(res.data.urlWithVersion);
        setUrlWithoutVersion(res.data.urlWithoutVersion);
        setShowGetUrlModal(true);
      }
    } catch (err) {
      console.error('Get URL error:', err);
      toastError(`Failed to get URL: ${getErrorMessage(err)}`);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(type);
      setTimeout(() => setCopiedUrl(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      toastError('Failed to copy to clipboard');
    }
  };

  const closeGetUrlModal = () => {
    setShowGetUrlModal(false);
    setUrlItem(null);
    setUrlWithVersion("");
    setUrlWithoutVersion("");
    setCopiedUrl(null);
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      handleUpload(selectedFiles);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFolderSelect = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      handleUpload(selectedFiles);
    }
    e.target.value = '';
  };

  const handleMongoFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      setMongoImportFiles(selectedFiles);
      setShowMongoImportModal(true);
    }
    e.target.value = '';
  };

  const executeMongoImport = async (collectionName) => {
    setUploading(true);
    try {
      let successCount = 0;
      let failCount = 0;

      for (const file of mongoImportFiles) {
        try {
          // Use provided collection name (only if single file or user wants all in one, but usually distinct)
          // If user provided a name, use it. But for multiple files, this merges them? 
          // Current UI allows one name. If multiple files, reusing name implies merging.
          // If name empty, use filename.
          const res = await importToMongoDB(file, collectionName);
          if (res.data.success) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (err) {
          console.error("Import failed for", file.name, err);
          failCount++;
        }
      }

      if (failCount === 0) {
        success(`Successfully imported ${successCount} file(s) into MongoDB!`);
      } else {
        toastError(`Imported ${successCount} files. ${failCount} failed.`);
      }

      setShowMongoImportModal(false);
      setMongoImportFiles([]);
    } catch (err) {
      console.error("Mongo import error:", err);
      toastError("Import failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.target.classList.contains('drop-zone')) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };



  const traverseFileTree = async (item, path = '') => {
    if (item.isFile) {
      return new Promise((resolve) => {
        item.file((file) => {
          // Add custom property to persist path
          file.dndPath = path + file.name;
          resolve([file]);
        });
      });
    } else if (item.isDirectory) {
      const dirReader = item.createReader();
      return new Promise((resolve) => {
        const readEntries = async () => {
          let entries = [];

          // readEntries only returns a subset, so we need to loop until empty
          const getBatch = () => {
            return new Promise((resolveEntries) => {
              dirReader.readEntries((batch) => {
                resolveEntries(batch);
              });
            });
          };

          let batch = await getBatch();
          while (batch.length > 0) {
            entries = [...entries, ...batch];
            batch = await getBatch();
          }

          let files = [];
          for (const entry of entries) {
            const nestedFiles = await traverseFileTree(entry, path + item.name + '/');
            files = [...files, ...nestedFiles];
          }
          resolve(files);
        };
        readEntries();
      });
    }
    return [];
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = e.dataTransfer.items;

    if (items && items.length > 0) {
      let resultFiles = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i].webkitGetAsEntry ? items[i].webkitGetAsEntry() : items[i].getAsEntry ? items[i].getAsEntry() : null;
        if (item) {
          const itemFiles = await traverseFileTree(item);
          resultFiles = [...resultFiles, ...itemFiles];
        }
      }

      if (resultFiles.length > 0) {
        if (storageType === 'mongodb') {
          // If in MongoDB mode, open import modal instead of uploading to Cloudinary
          setMongoImportFiles(resultFiles);
          setShowMongoImportModal(true);
        } else {
          handleUpload(resultFiles);
        }
      }
    } else {
      // Fallback for browsers not supporting webkitGetAsEntry
      const droppedFiles = Array.from(e.dataTransfer.files || []);
      if (droppedFiles.length > 0) {
        if (storageType === 'mongodb') {
          setMongoImportFiles(droppedFiles);
          setShowMongoImportModal(true);
        } else {
          handleUpload(droppedFiles);
        }
      }
    }
  };



  const processUpload = async (filesToProcess) => {
    setUploading(true);
    setUploadProgress(0);

    const queueItems = filesToProcess.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      file,
      name: file.name,
      status: 'pending',
      progress: 0
    }));

    setUploadQueue(queueItems);

    try {
      const res = await uploadMultipleFiles(
        filesToProcess,
        currentFolder === 'root' ? '' : currentFolder,
        (progress) => {
          setUploadProgress(progress);
        }
      );

      if (res.data.success) {
        const updatedQueue = queueItems.map((item) => {
          const result = res.data.results.find(r => r.original_filename === item.name);
          const error = res.data.errors.find(e => e.filename === item.name);

          return {
            ...item,
            status: result ? 'success' : 'error',
            progress: 100,
            error: error?.error
          };
        });

        setUploadQueue(updatedQueue);

        const successCount = res.data.successful;
        const failCount = res.data.failed;

        if (failCount === 0) {
          success(`✓ All ${successCount} files uploaded successfully!`);
        } else {
          toastError(`Uploaded ${successCount} files. ${failCount} failed.`);
        }

        fetchFiles();
        fetchAllFolders();

        setTimeout(() => {
          setUploadQueue([]);
        }, 3000);
      }
    } catch (err) {
      console.error('Upload error:', err);
      toastError(`Failed to upload files: ${getErrorMessage(err)}`);

      setUploadQueue(prev => prev.map(item => ({
        ...item,
        status: 'error',
        error: err.message
      })));
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleUpload = async (selectedFiles) => {
    if (!selectedFiles || selectedFiles.length === 0) return;

    // Check for duplicates with better nested folder support
    const duplicates = [];
    const topLevelItems = new Set();

    // Create a set of existing base names (without extension for images) and full names (for raw)
    // Cloudinary public_ids for images usually lack extensions, forcing us to check base names.
    const existingBaseNames = new Set([
      ...folders.map(f => f.name),
      ...files.map(f => {
        // resource_type 'folder' is filtered out of files array already
        // if raw, public_id usually has extension. if image/video, usually not.
        const name = f.public_id.split('/').pop();
        return name;
      })
    ]);

    // Extract unique top-level items from selected files
    for (const file of selectedFiles) {
      let topLevelName = file.name;

      if (file.dndPath) {
        const parts = file.dndPath.split('/');
        topLevelName = parts[0];
      } else if (file.webkitRelativePath) {
        const parts = file.webkitRelativePath.split('/');
        topLevelName = parts[0];
      }

      // Track unique top-level items
      if (!topLevelItems.has(topLevelName)) {
        topLevelItems.add(topLevelName);

        // CHECK LOGIC:
        // 1. Strict match (e.g. folder "foo" exists, dragging "foo")
        // 2. Base name match (e.g. image "foo" exists, dragging "foo.jpg")

        let isDuplicate = false;

        if (existingBaseNames.has(topLevelName)) {
          isDuplicate = true;
        } else {
          // Check if base name matches any existing item
          // e.g. dragging "foo.jpg", existing is "foo"
          const baseName = topLevelName.replace(/\.[^/.]+$/, "");
          if (existingBaseNames.has(baseName)) {
            isDuplicate = true;
          }
        }

        if (isDuplicate) {
          const isDirEntry = file.dndPath || file.webkitRelativePath; // Approximation
          // Use 'file' type if unsure, but if it has path parts likely folder structure
          // But strict check: is the *conflicting* item a folder?
          // We can't easily know if "foo" in existingBaseNames is folder or file without looking up.
          // Let's look it up.
          const conflictingFolder = folders.find(f => f.name === topLevelName);
          const type = conflictingFolder ? 'folder' : 'file';

          duplicates.push({
            name: topLevelName,
            type: type
          });
        }
      }
    }

    if (duplicates.length > 0) {
      setDuplicateModal({
        isOpen: true,
        duplicates: duplicates,
        actionContext: { type: 'upload', payload: { files: selectedFiles, duplicates } }
      });
    } else {
      await processUpload(selectedFiles);
    }
  };

  const handleDuplicateAction = async (action) => {
    const { actionContext } = duplicateModal;
    setDuplicateModal({ isOpen: false, duplicates: [], actionContext: null });

    if (!actionContext) return;
    const { type, payload } = actionContext;

    // UPLOAD HANDLE
    if (type === 'upload') {
      const { files, duplicates } = payload;
      let finalFiles = [];

      if (action === 'skip') {
        // Skip duplicates
        finalFiles = files.filter(file => {
          const name = file.dndPath ? file.dndPath.split('/')[0] : (file.webkitRelativePath?.split('/')[0] || file.name);
          return !duplicates.some(d => d.name === name);
        });
      } else if (action === 'keep') {
        // Rename using (1)
        const duplicateNames = new Set(duplicates.map(d => d.name));

        finalFiles = files.map(file => {
          let topLevelName = file.dndPath ? file.dndPath.split('/')[0] : (file.webkitRelativePath?.split('/')[0] || file.name);

          if (duplicateNames.has(topLevelName)) {
            // It needs renaming
            const newName = getNextName(topLevelName); // Generate (1)

            // Update path
            if (file.dndPath) {
              file.dndPath = file.dndPath.replace(topLevelName, newName);
            } else if (file.webkitRelativePath) {
              file.dndPath = file.webkitRelativePath.replace(topLevelName, newName);
            } else {
              file.dndPath = newName; // For flat files, dndPath acts as rename target
            }
          }
          return file;
        });
      }

      if (finalFiles.length > 0) await processUpload(finalFiles);

    }
    // CREATE FOLDER HANDLE
    else if (type === 'createFolder') {
      if (action === 'keep') {
        const newName = getNextName(payload.name);
        handleCreateFolder(newName);
      }
    }
    // RENAME HANDLE
    else if (type === 'rename') {
      if (action === 'keep') {
        const newName = getNextName(payload.newName);
        executeRename(newName);
      }
    }
  };

  const handleDeleteFile = async (public_id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete File',
      message: 'Delete this file? This action cannot be undone.',
      type: 'danger',
      confirmText: 'Delete',
      onConfirm: async () => {
        setIsLoading(true);
        try {
          await deleteFile(public_id);
          fetchFiles();
          success('File deleted successfully!');
        } catch (err) {
          console.error('Delete error:', err);
          toastError(`Failed to delete file: ${getErrorMessage(err)}`);
        } finally {
          setIsLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleDeleteFolder = async (folderPath) => {
    const folderName = folderPath.split('/').pop();
    setConfirmModal({
      isOpen: true,
      title: 'Delete Folder',
      message: `Delete folder "${folderName}" and all its contents? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Delete',
      onConfirm: async () => {
        setIsLoading(true);
        try {
          await deleteFolder(folderPath);

          const currentPath = folderStack.slice(1).join('/');
          if (currentPath.startsWith(folderPath)) {
            const parentPath = folderPath.split('/').slice(0, -1);
            if (parentPath.length === 0) {
              setFolderStack(['root']);
            } else {
              setFolderStack(['root', ...parentPath]);
            }
          }

          setTimeout(() => {
            fetchFiles();
            fetchAllFolders();
          }, 500);

          success('Folder deleted successfully!');
        } catch (err) {
          console.error('Delete folder error:', err);
          toastError(`Failed to delete folder: ${getErrorMessage(err)}`);
        } finally {
          setIsLoading(false);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const toggleFolder = (folderPath) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderPath]: !prev[folderPath]
    }));
  };

  const buildFolderTree = (folders) => {
    const tree = {};

    folders.forEach(folder => {
      const parts = folder.path.split('/');
      let current = tree;

      parts.forEach((part, index) => {
        if (!current[part]) {
          current[part] = {
            name: part,
            path: parts.slice(0, index + 1).join('/'),
            children: {}
          };
        }
        current = current[part].children;
      });
    });

    return tree;
  };

  const renderFolderTree = (tree, level = 0) => {
    return Object.values(tree).map(folder => {
      const isExpanded = expandedFolders[folder.path];
      const hasChildren = Object.keys(folder.children).length > 0;
      const isActive = currentFolder === folder.path;

      return (
        <div key={folder.path}>
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors cursor-pointer ${isActive
              ? "bg-blue-50 text-blue-600"
              : "hover:bg-gray-100 text-gray-700"
              }`}
            style={{ paddingLeft: `${(level + 1) * 12}px` }}
          >
            {hasChildren && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFolder(folder.path);
                }}
                className="p-0.5 hover:bg-gray-200 rounded"
              >
                <ChevronRight
                  className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                />
              </button>
            )}
            {!hasChildren && <div className="w-4" />}
            <div
              onClick={() => navigateToPath(folder.path)}
              className="flex items-center gap-2 flex-1"
            >
              <Folder className="w-4 h-4" />
              <span className="text-sm font-medium truncate">{folder.name}</span>
            </div>
          </div>
          {isExpanded && hasChildren && (
            <div>
              {renderFolderTree(folder.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const openImageViewer = (file) => {
    setViewingImage(file);
    setImageZoom(1);
    setImageRotation(0);
  };

  const closeImageViewer = () => {
    setViewingImage(null);
    setImageZoom(1);
    setImageRotation(0);
  };

  const zoomIn = () => {
    setImageZoom(prev => Math.min(prev + 0.25, 3));
  };

  const zoomOut = () => {
    setImageZoom(prev => Math.max(prev - 0.25, 0.5));
  };

  const rotateImage = () => {
    setImageRotation(prev => (prev + 90) % 360);
  };

  const resetImageView = () => {
    setImageZoom(1);
    setImageRotation(0);
  };

  const filteredFiles = files.filter(file =>
    file.public_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredFolders = folders.filter(folder =>
    folder.public_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredCollections = collections.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const folderTree = buildFolderTree(allFolders);

  return (
    <div className="flex h-screen bg-gray-50 relative">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/50 backdrop-blur-sm">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        type={confirmModal.type}
        confirmText={confirmModal.confirmText}
        isLoading={isLoading}

      />

      <MongoImportModal
        isOpen={showMongoImportModal}
        onClose={() => setShowMongoImportModal(false)}
        files={mongoImportFiles}
        onImport={executeMongoImport}
        uploading={uploading}
      />

      <DuplicateHandlerModal
        isOpen={duplicateModal.isOpen}
        onClose={() => setDuplicateModal({ ...duplicateModal, isOpen: false })}
        duplicates={duplicateModal.duplicates}
        onAction={handleDuplicateAction}
      />

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Folder className="w-6 h-6 text-primary-600" />
              File Manager
            </h1>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 md:hidden hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
                title="Close Sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="mt-4 bg-slate-100 p-1 rounded-lg flex transition-colors">
            <button
              onClick={() => setStorageType('cloudinary')}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${storageType === 'cloudinary'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <Cloud className="w-4 h-4" />
              Cloudinary
            </button>
            <button
              onClick={() => setStorageType('mongodb')}
              className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${storageType === 'mongodb'
                ? 'bg-white text-primary-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              <Database className="w-4 h-4" />
              Mongo DB
            </button>
          </div>
        </div>

        <div className="p-4 space-y-2">
          {storageType === 'cloudinary' && (
            <button
              onClick={() => setShowNewFolderModal(true)}
              className="w-full flex items-center gap-3 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <FolderPlus className="w-5 h-5" />
              New Folder
            </button>
          )}

          <label className={`w-full flex items-center gap-3 px-4 py-3 ${storageType === 'mongodb' ? 'bg-primary-600 hover:bg-primary-700' : 'bg-green-600 hover:bg-green-700'} text-white rounded-lg transition-colors cursor-pointer`}>
            {storageType === 'mongodb' ? <Database className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
            {uploading ? "Processing..." : (storageType === 'mongodb' ? "Import Data" : "Upload Files")}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={storageType === 'mongodb' ? ".csv, .json" : "*"}
              onChange={storageType === 'mongodb' ? handleMongoFileSelect : handleFileSelect}
              className="hidden"
              disabled={uploading}
            />
          </label>

          {storageType === 'cloudinary' && (
            <label className="w-full flex items-center gap-3 px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer">
              <FolderInput className="w-5 h-5" />
              {uploading ? "Uploading..." : "Upload Folder"}
              <input
                type="file"
                // @ts-ignore
                webkitdirectory=""
                directory=""
                multiple
                onChange={handleFolderSelect}
                className="hidden"
                disabled={uploading}
              />
            </label>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-1">
            <button
              onClick={() => setFolderStack(["root"])}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${folderStack.length === 1
                ? "bg-primary-50 text-primary-600"
                : "hover:bg-slate-100 text-slate-700"
                }`}
            >
              <Home className="w-4 h-4" />
              <span className="text-sm font-medium">Home</span>
            </button>

            {allFolders.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-gray-500 uppercase px-3 mb-2">
                  Folders
                </p>
                {renderFolderTree(folderTree)}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="text-xs text-gray-500">
            <p className="font-medium mb-1">Storage</p>
            {storageType === 'cloudinary' ? (
              <div className="flex justify-between">
                <span>{files.length} files</span>
                <span>{folders.length} folders</span>
              </div>
            ) : (
              <div className="flex justify-between">
                <span>MongoDB Collections</span>
                <span>{collections.length} items</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {storageType === 'mongodb' && (
          <div className="bg-white border-b border-slate-200 p-4">
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-1.5 md:hidden hover:bg-gray-100 rounded-lg text-gray-600 transition-colors flex-shrink-0"
              >
                <List className="w-5 h-5" />
              </button>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search collections..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchCollections}
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className={`w-5 h-5 ${loadingCollections ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 rounded-lg transition-colors ${viewMode === "list"
                    ? "bg-primary-100 text-primary-600"
                    : "text-slate-600 hover:bg-slate-100"
                    }`}
                >
                  <List className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2 rounded-lg transition-colors ${viewMode === "grid"
                    ? "bg-primary-100 text-primary-600"
                    : "text-slate-600 hover:bg-slate-100"
                    }`}
                >
                  <Grid3x3 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
        {storageType === 'cloudinary' && (
          <div className="bg-white border-b border-slate-200 p-4">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="flex items-center gap-2 text-sm overflow-x-auto no-scrollbar mask-linear-fade">
                <button
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-1.5 -ml-1.5 md:hidden hover:bg-gray-100 rounded-lg text-gray-600 transition-colors flex-shrink-0"
                >
                  <List className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-1 flex-nowrap whitespace-nowrap">
                  <button
                    onClick={() => setFolderStack(["root"])}
                    className="flex items-center gap-1 text-slate-600 hover:text-primary-600 transition-colors flex-shrink-0"
                  >
                    <Home className="w-4 h-4" />
                    <span className="hidden xs:inline">Home</span>
                  </button>
                  {folderStack.slice(1).map((folder, index) => (
                    <React.Fragment key={index}>
                      <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <button
                        onClick={() => navigateToFolder(index + 1)}
                        className="text-slate-600 hover:text-primary-600 transition-colors font-medium flex-shrink-0"
                      >
                        {folder}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => { fetchFiles(); fetchAllFolders(); }}
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Refresh"
                >
                  <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 rounded-lg transition-colors ${viewMode === "list"
                    ? "bg-primary-100 text-primary-600"
                    : "text-slate-600 hover:bg-slate-100"
                    }`}
                >
                  <List className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2 rounded-lg transition-colors ${viewMode === "grid"
                    ? "bg-primary-100 text-primary-600"
                    : "text-slate-600 hover:bg-slate-100"
                    }`}
                >
                  <Grid3x3 className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search files and folders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {selectedItems.length > 0 && (
              <div className="bg-primary-50 border border-primary-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-primary-600 flex-shrink-0" />
                  <span className="text-sm font-medium text-primary-900 truncate">
                    {selectedItems.length} item(s) selected
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={handleDownloadSelected}
                    className="px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2 text-sm flex-1 sm:flex-none justify-center"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                  <button
                    onClick={handleDeleteSelected}
                    className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 text-sm flex-1 sm:flex-none justify-center"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                  <button
                    onClick={clearSelection}
                    className="px-3 py-1.5 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors flex items-center gap-2 text-sm"
                    title="Clear Selection"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={selectedItems.length === folders.length + files.length && selectedItems.length > 0 ? clearSelection : selectAll}
                className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
              >
                {selectedItems.length === folders.length + files.length && selectedItems.length > 0 ? "Deselect All" : "Select All"}
              </button>
            </div>
          </div>
        )}

        {/* Upload Progress */}
        {uploading && (
          <div className="bg-blue-50 border-b border-blue-100 p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                  <span className="text-sm text-blue-900 font-medium">
                    Uploading {uploadQueue.length} file(s)...
                  </span>
                </div>
                <span className="text-sm text-blue-700 font-medium">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* Progress indicator UI */}
        {
          operationProgress.show && (
            <div className="bg-purple-50 border-b border-purple-100 p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                    <span className="text-sm text-purple-900 font-medium">
                      {operationProgress.operation} {operationProgress.total} item(s)...
                    </span>
                  </div>
                  <span className="text-sm text-purple-700 font-medium">
                    {operationProgress.current} / {operationProgress.total}
                  </span>
                </div>
                <div className="w-full bg-purple-200 rounded-full h-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(operationProgress.current / operationProgress.total) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )
        }

        {/* Upload Queue Status */}
        {uploadQueue.length > 0 && !uploading && storageType === 'cloudinary' && (
          <div className="bg-slate-50 border-b border-slate-200 p-4 max-h-32 overflow-y-auto">
            <div className="space-y-1">
              {uploadQueue.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 flex-1 truncate">
                    {item.status === 'success' && <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />}
                    {item.status === 'error' && <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />}
                    <span className="truncate">{item.name}</span>
                  </div>
                  <span className={`text-xs ${item.status === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                    {item.status === 'success' ? 'Done' : 'Failed'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {storageType === 'mongodb' ? (
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
            {/* Collections View */}
            {loadingCollections ? (
              <div className="flex items-center justify-center h-full">
                <LoadingSpinner size="lg" />
              </div>
            ) : filteredCollections.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Database className="w-20 h-20 mb-4 text-slate-300" />
                <p className="text-lg font-medium">No collections found</p>
                <p className="text-sm mb-4">Import files to create collections</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
                >
                  <Upload className="w-5 h-5" />
                  Import Data
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Database className="w-4 h-4" />
                    Collections ({filteredCollections.length})
                  </h3>
                </div>

                <div className={viewMode === "grid"
                  ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                  : "space-y-2"
                }>
                  {filteredCollections.map((col) => (
                    <div
                      key={col.name}
                      className={`group relative ${viewMode === "grid"
                        ? "flex flex-col p-4 border-2 rounded-xl hover:border-primary-400 hover:bg-white bg-white transition-all cursor-pointer shadow-sm"
                        : "flex items-center gap-4 p-3 border rounded-lg hover:bg-white bg-white transition-all cursor-pointer shadow-sm"
                        } border-slate-200`}
                    >
                      <div className={`flex items-center justify-center ${viewMode === 'grid' ? 'mb-3' : ''}`}>
                        <div className={`rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 ${viewMode === 'grid' ? 'w-12 h-12' : 'w-10 h-10'}`}>
                          <Database className={viewMode === 'grid' ? "w-6 h-6" : "w-5 h-5"} />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-slate-800 truncate ${viewMode === 'grid' ? 'text-center' : ''}`}>
                          {col.name}
                        </p>
                        <div className={`flex items-center gap-2 text-xs text-slate-500 mt-1 ${viewMode === 'grid' ? 'justify-center' : ''}`}>
                          <span>{col.count} docs</span>
                          <span>•</span>
                          <span>{formatFileSize(col.size)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (


          <div
            className={`flex-1 overflow-y-auto p-3 sm:p-6 drop-zone relative ${isDragging ? 'bg-primary-50' : ''}`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={(e) => {
              // Only deselect if clicking the direct container (not recursive children which might have their own handlers)
              // But since children often bubble up, we should check if e.target is one of the container elements
              // Or simpler: rely on stopPropagation in children interactions (like selection, rename, etc.)
              // The user request says "clicking outside". The drop-zone is the "outside" of the items.
              // @ts-ignore
              if (e.target.classList.contains('drop-zone') || e.target === e.currentTarget) {
                clearSelection();
              }
            }}
          >
            {isDragging && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-primary-100 bg-opacity-90 border-4 border-dashed border-primary-400 rounded-lg">
                <div className="text-center">
                  <UploadCloud className="w-20 h-20 text-primary-600 mx-auto mb-4" />
                  <p className="text-2xl font-bold text-primary-900 mb-2">Drop files here</p>
                  <p className="text-primary-700">Release to upload files to this folder</p>
                </div>
              </div>
            )}

            {filteredFolders.length === 0 && filteredFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <UploadCloud className="w-20 h-20 mb-4" />
                <p className="text-lg font-medium">This folder is empty</p>
                <p className="text-sm mb-4">Create a folder or upload files to get started</p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
                >
                  <Upload className="w-5 h-5" />
                  Upload Files
                </button>
              </div>
            ) : (
              <>
                {filteredFolders.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                      <Folder className="w-4 h-4" />
                      Folders ({filteredFolders.length})
                    </h3>
                    <div className={viewMode === "grid"
                      ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                      : "space-y-2"
                    }>
                      {filteredFolders.map((folder) => {
                        const folderName = folder.name || folder.public_id.split('/').pop();
                        const selected = isItemSelected(folder);

                        return (
                          <div
                            key={folder.public_id}
                            className={`group relative ${viewMode === "grid"
                              ? "flex flex-col items-center p-4 border-2 rounded-xl hover:border-primary-400 hover:bg-primary-50 transition-all cursor-pointer"
                              : "flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
                              } ${selected ? 'border-primary-500 bg-primary-50' : 'border-slate-200'}`}
                          >
                            {/* Selection Checkbox */}
                            <div
                              className="absolute top-2 left-2 z-10"
                              onClick={(e) => toggleSelectItem(folder, e)}
                            >
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${selected ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300 group-hover:border-blue-400'
                                }`}>
                                {selected && <CheckCircle className="w-4 h-4 text-white" />}
                              </div>
                            </div>

                            <div onClick={() => enterFolder(folderName)} className="flex-1 flex items-center gap-3 w-full">
                              <Folder className={viewMode === "grid" ? "w-12 h-12 text-primary-500" : "w-8 h-8 text-primary-500"} />
                              {viewMode === "list" && (
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-slate-800 truncate">{folderName}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <p className="text-xs text-slate-500">Folder</p>
                                    {folder.created_at && (
                                      <>
                                        <span className="text-xs text-slate-400">•</span>
                                        <p className="text-xs text-slate-500">
                                          Created: {formatDate(folder.created_at)}
                                        </p>
                                      </>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                            {viewMode === "grid" && (
                              <p className="text-sm font-medium text-gray-700 text-center truncate w-full mt-2">
                                {folderName}
                              </p>
                            )}

                            {/* Action Buttons */}
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteFolder(folder.public_id);
                                }}
                                className="p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredFiles.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Files ({filteredFiles.length})
                    </h3>
                    <div className={viewMode === "grid"
                      ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                      : "space-y-2"
                    }>
                      {filteredFiles.map((file) => {
                        const selected = isItemSelected(file);
                        const fileName = file.public_id.split('/').pop();

                        return (
                          <div
                            key={file.public_id}
                            className={`group relative ${viewMode === "grid"
                              ? "border-2 rounded-xl overflow-hidden hover:border-primary-400 hover:shadow-lg transition-all"
                              : "flex items-center gap-3 p-3 border rounded-lg hover:bg-slate-50 transition-all"
                              } ${selected ? 'border-primary-500 ring-2 ring-primary-200' : 'border-slate-200'}`}
                          >
                            {/* Selection Checkbox */}
                            <div
                              className="absolute top-2 left-2 z-10"
                              onClick={(e) => toggleSelectItem(file, e)}
                            >
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${selected ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300 group-hover:border-blue-400'
                                }`}>
                                {selected && <CheckCircle className="w-4 h-4 text-white" />}
                              </div>
                            </div>

                            {file.resource_type === "image" ? (
                              <>
                                {viewMode === "grid" ? (
                                  <div className="relative">
                                    <img
                                      src={file.secure_url}
                                      alt={file.public_id}
                                      className="w-full h-40 object-cover cursor-pointer"
                                      onClick={() => openImageViewer(file)}
                                    />
                                    <div className="p-2 bg-white">
                                      <p className="text-sm font-medium text-gray-700 truncate">
                                        {fileName}
                                      </p>
                                      <p className="text-xs text-gray-500">{file.format?.toUpperCase()}</p>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <img
                                      src={file.secure_url}
                                      alt={file.public_id}
                                      className="w-16 h-16 object-cover rounded-lg cursor-pointer ml-8 flex-shrink-0"
                                      onClick={() => openImageViewer(file)}
                                    />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-medium text-gray-800 truncate">
                                        {fileName}
                                      </p>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                        <p className="text-xs text-gray-500">{file.format?.toUpperCase()} • Image</p>
                                        {file.bytes && (
                                          <>
                                            <span className="text-xs text-gray-400">•</span>
                                            <p className="text-xs text-gray-500">{formatFileSize(file.bytes)}</p>
                                          </>
                                        )}
                                        {file.created_at && (
                                          <>
                                            <span className="text-xs text-gray-400">•</span>
                                            <p className="text-xs text-gray-500">
                                              Created: {formatDate(file.created_at)}
                                            </p>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </>
                                )}
                              </>
                            ) : (
                              <div className={viewMode === "grid" ? "p-4 flex flex-col items-center w-full" : "flex items-center gap-3 flex-1 ml-8"}>
                                <File className={viewMode === "grid" ? "w-12 h-12 text-gray-400" : "w-8 h-8 text-gray-400 flex-shrink-0"} />
                                <div className={viewMode === "grid" ? "text-center mt-2 w-full" : "flex-1 min-w-0"}>
                                  <p className={`font-medium text-gray-700 truncate ${viewMode === "list" ? "text-sm" : "text-sm"}`}>
                                    {fileName}
                                  </p>
                                  <div className={`flex flex-wrap items-center gap-1.5 mt-0.5 ${viewMode === "list" ? "" : "text-center"}`}>
                                    <p className="text-xs text-gray-500">{file.resource_type}</p>
                                    {file.bytes && (
                                      <>
                                        <span className="text-xs text-gray-400">•</span>
                                        <p className="text-xs text-gray-500">{formatFileSize(file.bytes)}</p>
                                      </>
                                    )}
                                    {file.created_at && (
                                      <>
                                        <span className="text-xs text-gray-400">•</span>
                                        <p className="text-xs text-gray-500">
                                          Created: {formatDate(file.created_at)}
                                        </p>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Action Buttons */}
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                              <button
                                onClick={(e) => handleGetUrl(file, e)}
                                className="p-1.5 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                                title="Get URL"
                              >
                                <LinkIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => startRename(file, e)}
                                className="p-1.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                                title="Rename"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteFile(file.public_id);
                                }}
                                className="p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Mobile Floating Action Button */}
      <div className={`md:hidden fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 ${isSidebarOpen ? 'hidden' : ''}`}>
        {mobileMenuOpen && (
          <div className="flex flex-col items-end gap-3 mb-2 animate-in slide-in-from-bottom-10 fade-in duration-200">
            <button
              onClick={() => {
                setShowNewFolderModal(true);
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 px-3 py-2 bg-white text-slate-700 shadow-lg shadow-slate-200/50 rounded-full border border-slate-100 font-medium active:scale-95 transition-transform"
            >
              <span className="text-xs font-semibold">New Folder</span>
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 shadow-sm border border-primary-200">
                <FolderPlus className="w-4 h-4" />
              </div>
            </button>

            <label className="flex items-center gap-2 px-3 py-2 bg-white text-slate-700 shadow-lg shadow-slate-200/50 rounded-full border border-slate-100 font-medium cursor-pointer active:scale-95 transition-transform">
              <span className="text-xs font-semibold">Upload Files</span>
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-200">
                <Upload className="w-4 h-4" />
              </div>
              <input
                type="file"
                multiple
                onChange={(e) => {
                  handleFileSelect(e);
                  setMobileMenuOpen(false);
                }}
                className="hidden"
              />
            </label>

            <label className="flex items-center gap-2 px-3 py-2 bg-white text-slate-700 shadow-lg shadow-slate-200/50 rounded-full border border-slate-100 font-medium cursor-pointer active:scale-95 transition-transform">
              <span className="text-xs font-semibold">Upload Folder</span>
              <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-600 shadow-sm border border-violet-200">
                <FolderInput className="w-4 h-4" />
              </div>
              <input
                type="file"
                // @ts-ignore
                webkitdirectory=""
                directory=""
                multiple
                onChange={(e) => {
                  handleFolderSelect(e);
                  setMobileMenuOpen(false);
                }}
                className="hidden"
              />
            </label>
          </div>
        )}

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`w-12 h-12 bg-primary-600 text-white rounded-full shadow-xl shadow-primary-600/30 flex items-center justify-center transition-all duration-300 hover:bg-primary-700 active:scale-90 ${mobileMenuOpen ? 'rotate-45 bg-red-500 hover:bg-red-600' : ''
            }`}
        >
          <Plus className="w-6 h-6" />
        </button>
      </div >

      {/* Mobile Menu Backdrop */}
      {
        mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-slate-900/40 z-30 md:hidden backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
        )
      }

      {/* New Folder Modal */}
      {
        showNewFolderModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-slate-800 mb-4">Create New Folder</h3>
              <input
                type="text"
                placeholder="Folder name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleCreateFolder()}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={handleCreateFolder}
                  className="flex-1 bg-primary-600 text-white px-4 py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  Create
                </button>
                <button
                  onClick={() => {
                    setShowNewFolderModal(false);
                    setNewFolderName("");
                  }}
                  className="flex-1 bg-slate-200 text-slate-700 px-4 py-3 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Rename Modal */}
      {
        showRenameModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-slate-800 mb-4">Rename Item</h3>
              <input
                type="text"
                placeholder="New name"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && executeRename()}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 mb-4"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={executeRename}
                  className="flex-1 bg-primary-600 text-white px-4 py-3 rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  Rename
                </button>
                <button
                  onClick={cancelRename}
                  className="flex-1 bg-slate-200 text-slate-700 px-4 py-3 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* Get URL Modal */}
      {
        showGetUrlModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-slate-800">Get File URL</h3>
                <button
                  onClick={closeGetUrlModal}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-sm font-medium text-slate-700 mb-1">File</p>
                  <p className="text-sm text-slate-600">{urlItem?.public_id}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-700 mb-2 block">
                    File URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={urlWithVersion}
                      readOnly
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-sm"
                    />
                    <button
                      onClick={() => copyToClipboard(urlWithVersion, 'with')}
                      className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
                    >
                      {copiedUrl === 'with' ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Clipboard className="w-4 h-4" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    URL with version number for cache busting
                  </p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={closeGetUrlModal}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )
      }


      {/* Image Viewer Modal */}
      {
        viewingImage && (
          <div className="fixed inset-0 bg-black bg-opacity-95 flex items-center justify-center z-50">
            <div className="relative w-full h-full flex flex-col">
              {/* Header with controls */}
              <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/70 to-transparent p-4 z-10">
                <div className="flex items-center justify-between">
                  <div className="text-white">
                    <h3 className="text-lg font-semibold truncate max-w-md">
                      {viewingImage.public_id.split('/').pop()}
                    </h3>
                    <p className="text-sm text-gray-300">
                      {viewingImage.format?.toUpperCase()} • {viewingImage.width}x{viewingImage.height}
                    </p>
                  </div>
                  <button
                    onClick={closeImageViewer}
                    className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <X className="w-6 h-6 text-white" />
                  </button>
                </div>
              </div>

              {/* Image container */}
              <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
                <div className="relative max-w-full max-h-full flex items-center justify-center">
                  <img
                    src={viewingImage.secure_url}
                    alt={viewingImage.public_id}
                    className="max-w-full max-h-full object-contain transition-transform duration-200"
                    style={{
                      transform: `scale(${imageZoom}) rotate(${imageRotation}deg)`,
                    }}
                  />
                </div>
              </div>

              {/* Bottom controls */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 z-10">
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={zoomOut}
                    disabled={imageZoom <= 0.5}
                    className="p-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    <ZoomOut className="w-5 h-5 text-white" />
                  </button>

                  <div className="px-4 py-2 bg-white/10 rounded-lg">
                    <span className="text-white font-medium">{Math.round(imageZoom * 100)}%</span>
                  </div>

                  <button
                    onClick={zoomIn}
                    disabled={imageZoom >= 3}
                    className="p-3 bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    <ZoomIn className="w-5 h-5 text-white" />
                  </button>

                  <button
                    onClick={rotateImage}
                    className="p-3 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <RotateCw className="w-5 h-5 text-white" />
                  </button>

                  <button
                    onClick={resetImageView}
                    className="px-4 py-3 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <span className="text-white font-medium">Reset</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
};

export default FileManager;