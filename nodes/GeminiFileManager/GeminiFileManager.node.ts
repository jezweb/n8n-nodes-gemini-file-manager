import {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  NodeOperationError,
  IDataObject,
  NodeConnectionType,
} from 'n8n-workflow';
import axios from 'axios';

export class GeminiFileManager implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Gemini File Manager',
    name: 'geminiFileManager',
    icon: 'file:gemini.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Manage files with Google Gemini Files API - upload, list, and manage files for AI workflows',
    defaults: {
      name: 'Gemini File Manager',
    },
    inputs: [NodeConnectionType.Main],
    outputs: [NodeConnectionType.Main],
    credentials: [
      {
        name: 'geminiApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'File',
            value: 'file',
            description: 'Manage individual files',
          },
          {
            name: 'Batch',
            value: 'batch',
            description: 'Batch operations on multiple files',
          },
        ],
        default: 'file',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['file'],
          },
        },
        options: [
          {
            name: 'Upload',
            value: 'upload',
            description: 'Upload a file to Gemini Files API',
            action: 'Upload a file',
          },
          {
            name: 'List',
            value: 'list',
            description: 'List all uploaded files',
            action: 'List files',
          },
          {
            name: 'Get',
            value: 'get',
            description: 'Get file metadata',
            action: 'Get file metadata',
          },
          {
            name: 'Delete',
            value: 'delete',
            description: 'Delete a file',
            action: 'Delete a file',
          },
        ],
        default: 'upload',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['batch'],
          },
        },
        options: [
          {
            name: 'Upload Multiple',
            value: 'uploadMultiple',
            description: 'Upload multiple files at once',
            action: 'Upload multiple files',
          },
          {
            name: 'Delete Multiple',
            value: 'deleteMultiple',
            description: 'Delete multiple files',
            action: 'Delete multiple files',
          },
          {
            name: 'Upload from Storage',
            value: 'uploadFromStorage',
            description: 'Upload files from Google Cloud Storage',
            action: 'Upload files from storage',
          },
        ],
        default: 'uploadMultiple',
      },
      // File Upload Options
      {
        displayName: 'Input Type',
        name: 'inputType',
        type: 'options',
        displayOptions: {
          show: {
            resource: ['file'],
            operation: ['upload'],
          },
        },
        options: [
          {
            name: 'Binary Data',
            value: 'binary',
            description: 'Upload file from binary field',
          },
          {
            name: 'URL',
            value: 'url',
            description: 'Upload file from URL',
          },
        ],
        default: 'binary',
      },
      {
        displayName: 'Binary Property',
        name: 'binaryPropertyName',
        type: 'string',
        default: 'data',
        required: true,
        displayOptions: {
          show: {
            resource: ['file'],
            operation: ['upload'],
            inputType: ['binary'],
          },
        },
        description: 'Name of the binary property containing the file data',
      },
      {
        displayName: 'File URL',
        name: 'fileUrl',
        type: 'string',
        default: '',
        required: true,
        displayOptions: {
          show: {
            resource: ['file'],
            operation: ['upload'],
            inputType: ['url'],
          },
        },
        description: 'URL of the file to upload',
      },
      {
        displayName: 'Display Name',
        name: 'displayName',
        type: 'string',
        default: '',
        displayOptions: {
          show: {
            resource: ['file'],
            operation: ['upload'],
          },
        },
        description: 'Optional display name for the uploaded file',
      },
      // File Get Options
      {
        displayName: 'File Name',
        name: 'fileName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: {
          show: {
            resource: ['file'],
            operation: ['get', 'delete'],
          },
        },
        description: 'The name/ID of the file (e.g., files/abc-123)',
      },
      // Batch Upload Options
      {
        displayName: 'Binary Properties',
        name: 'binaryPropertyNames',
        type: 'string',
        default: 'data',
        required: true,
        displayOptions: {
          show: {
            resource: ['batch'],
            operation: ['uploadMultiple'],
          },
        },
        description: 'Comma-separated list of binary properties containing files to upload',
      },
      // Batch Delete Options
      {
        displayName: 'File Names',
        name: 'fileNames',
        type: 'string',
        default: '',
        required: true,
        displayOptions: {
          show: {
            resource: ['batch'],
            operation: ['deleteMultiple'],
          },
        },
        description: 'Comma-separated list of file names/IDs to delete',
      },
      // Storage Upload Options
      {
        displayName: 'Bucket Name',
        name: 'bucketName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: {
          show: {
            resource: ['batch'],
            operation: ['uploadFromStorage'],
          },
        },
        description: 'Google Cloud Storage bucket name',
      },
      {
        displayName: 'Prefix',
        name: 'prefix',
        type: 'string',
        default: '',
        displayOptions: {
          show: {
            resource: ['batch'],
            operation: ['uploadFromStorage'],
          },
        },
        description: 'Filter files by prefix (e.g., "documents/" to get all files in documents folder)',
      },
      {
        displayName: 'File Extension',
        name: 'fileExtension',
        type: 'string',
        default: '',
        displayOptions: {
          show: {
            resource: ['batch'],
            operation: ['uploadFromStorage'],
          },
        },
        description: 'Filter by file extension (e.g., "pdf", "mp4", "jpg")',
      },
      {
        displayName: 'Additional Options',
        name: 'additionalOptions',
        type: 'collection',
        placeholder: 'Add Option',
        default: {},
        displayOptions: {
          show: {
            resource: ['file', 'batch'],
          },
        },
        options: [
          {
            displayName: 'Page Size',
            name: 'pageSize',
            type: 'number',
            default: 100,
            description: 'Maximum number of files to return when listing',
          },
          {
            displayName: 'Page Token',
            name: 'pageToken',
            type: 'string',
            default: '',
            description: 'Token for pagination when listing files',
          },
          {
            displayName: 'Timeout',
            name: 'timeout',
            type: 'number',
            default: 300000,
            description: 'Upload timeout in milliseconds (default: 5 minutes)',
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: IDataObject[] = [];
    const credentials = await this.getCredentials('geminiApi');
    const apiKey = credentials.apiKey as string;

    const resource = this.getNodeParameter('resource', 0) as string;
    const operation = this.getNodeParameter('operation', 0) as string;

    // Helper function to upload a single file
    const uploadFile = async (itemIndex: number): Promise<IDataObject> => {
      const inputType = this.getNodeParameter('inputType', itemIndex) as string;
      const displayName = this.getNodeParameter('displayName', itemIndex, '') as string;
      const additionalOptions = this.getNodeParameter('additionalOptions', itemIndex, {}) as IDataObject;

      let fileData: Buffer;
      let mimeType: string;
      let fileName: string;

      if (inputType === 'binary') {
        const binaryPropertyName = this.getNodeParameter('binaryPropertyName', itemIndex) as string;
        const binaryData = this.helpers.assertBinaryData(itemIndex, binaryPropertyName);
        fileData = await this.helpers.getBinaryDataBuffer(itemIndex, binaryPropertyName);
        mimeType = binaryData.mimeType || 'application/octet-stream';
        fileName = binaryData.fileName || 'file';
      } else {
        const fileUrl = this.getNodeParameter('fileUrl', itemIndex) as string;
        const response = await axios.get(fileUrl, { responseType: 'arraybuffer' });
        fileData = Buffer.from(response.data);
        mimeType = response.headers['content-type'] || 'application/octet-stream';
        fileName = fileUrl.split('/').pop() || 'file';
      }

      // Start resumable upload
      const initResponse = await axios.post(
        'https://generativelanguage.googleapis.com/upload/v1beta/files',
        JSON.stringify({
          file: {
            display_name: displayName || fileName,
          },
        }),
        {
          headers: {
            'x-goog-api-key': apiKey,
            'X-Goog-Upload-Protocol': 'resumable',
            'X-Goog-Upload-Command': 'start',
            'X-Goog-Upload-Header-Content-Length': fileData.length.toString(),
            'X-Goog-Upload-Header-Content-Type': mimeType,
            'Content-Type': 'application/json',
          },
          timeout: additionalOptions.timeout as number || 300000,
        }
      );

      const uploadUrl = initResponse.headers['x-goog-upload-url'];

      // Upload the actual file data
      const uploadResponse = await axios.put(uploadUrl, fileData, {
        headers: {
          'Content-Length': fileData.length.toString(),
          'X-Goog-Upload-Offset': '0',
          'X-Goog-Upload-Command': 'upload, finalize',
        },
        timeout: additionalOptions.timeout as number || 300000,
      });

      return uploadResponse.data.file as IDataObject;
    };

    // Helper function to list files
    const listFiles = async (itemIndex: number): Promise<IDataObject[]> => {
      const additionalOptions = this.getNodeParameter('additionalOptions', itemIndex, {}) as IDataObject;

      const params: any = {};
      if (additionalOptions.pageSize) params.pageSize = additionalOptions.pageSize;
      if (additionalOptions.pageToken) params.pageToken = additionalOptions.pageToken;

      const response = await axios.get('https://generativelanguage.googleapis.com/v1beta/files', {
        headers: {
          'x-goog-api-key': apiKey,
        },
        params,
      });

      return response.data.files || [];
    };

    // Helper function to get file metadata
    const getFile = async (itemIndex: number): Promise<IDataObject> => {
      const fileName = this.getNodeParameter('fileName', itemIndex) as string;

      const response = await axios.get(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, {
        headers: {
          'x-goog-api-key': apiKey,
        },
      });

      return response.data as IDataObject;
    };

    // Helper function to delete a file
    const deleteFile = async (itemIndex: number): Promise<IDataObject> => {
      const fileName = this.getNodeParameter('fileName', itemIndex) as string;

      await axios.delete(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, {
        headers: {
          'x-goog-api-key': apiKey,
        },
      });

      return {
        success: true,
        message: `File ${fileName} deleted successfully`,
      };
    };

    // Helper function to upload multiple files
    const uploadMultipleFiles = async (itemIndex: number): Promise<IDataObject[]> => {
      const binaryPropertyNames = (this.getNodeParameter('binaryPropertyNames', itemIndex) as string).split(',').map(name => name.trim());
      const results: IDataObject[] = [];

      for (const propertyName of binaryPropertyNames) {
        try {
          const binaryData = this.helpers.assertBinaryData(itemIndex, propertyName);
          const fileData = await this.helpers.getBinaryDataBuffer(itemIndex, propertyName);
          const mimeType = binaryData.mimeType || 'application/octet-stream';
          const fileName = binaryData.fileName || 'file';

          // Upload each file
          const initResponse = await axios.post(
            'https://generativelanguage.googleapis.com/upload/v1beta/files',
            JSON.stringify({
              file: {
                display_name: fileName,
              },
            }),
            {
              headers: {
                'x-goog-api-key': apiKey,
                'X-Goog-Upload-Protocol': 'resumable',
                'X-Goog-Upload-Command': 'start',
                'X-Goog-Upload-Header-Content-Length': fileData.length.toString(),
                'X-Goog-Upload-Header-Content-Type': mimeType,
                'Content-Type': 'application/json',
              },
            }
          );

          const uploadUrl = initResponse.headers['x-goog-upload-url'];

          const uploadResponse = await axios.put(uploadUrl, fileData, {
            headers: {
              'Content-Length': fileData.length.toString(),
              'X-Goog-Upload-Offset': '0',
              'X-Goog-Upload-Command': 'upload, finalize',
            },
          });

          results.push(uploadResponse.data.file);
        } catch (error) {
          results.push({
            error: (error as Error).message,
            propertyName,
          });
        }
      }

      return results;
    };

    // Helper function to delete multiple files
    const deleteMultipleFiles = async (itemIndex: number): Promise<IDataObject[]> => {
      const fileNames = (this.getNodeParameter('fileNames', itemIndex) as string).split(',').map(name => name.trim());
      const results: IDataObject[] = [];

      for (const fileName of fileNames) {
        try {
          await axios.delete(`https://generativelanguage.googleapis.com/v1beta/${fileName}`, {
            headers: {
              'x-goog-api-key': apiKey,
            },
          });

          results.push({
            success: true,
            message: `File ${fileName} deleted successfully`,
          });
        } catch (error) {
          results.push({
            error: (error as Error).message,
            fileName,
          });
        }
      }

      return results;
    };

    // Helper function for storage upload (placeholder)
    const uploadFromStorage = async (itemIndex: number): Promise<IDataObject[]> => {
      throw new NodeOperationError(
        this.getNode(),
        'Google Cloud Storage integration requires additional setup. Please use the standard upload operations for now.',
        { itemIndex }
      );
    };

    // Process items
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
      try {
        if (resource === 'file') {
          if (operation === 'upload') {
            const result = await uploadFile(itemIndex);
            returnData.push(result);
          } else if (operation === 'list') {
            const result = await listFiles(itemIndex);
            returnData.push(...result);
          } else if (operation === 'get') {
            const result = await getFile(itemIndex);
            returnData.push(result);
          } else if (operation === 'delete') {
            const result = await deleteFile(itemIndex);
            returnData.push(result);
          }
        } else if (resource === 'batch') {
          if (operation === 'uploadMultiple') {
            const results = await uploadMultipleFiles(itemIndex);
            returnData.push(...results);
          } else if (operation === 'deleteMultiple') {
            const results = await deleteMultipleFiles(itemIndex);
            returnData.push(...results);
          } else if (operation === 'uploadFromStorage') {
            const results = await uploadFromStorage(itemIndex);
            returnData.push(...results);
          }
        }
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            error: (error as Error).message,
            itemIndex,
          });
          continue;
        }
        throw error;
      }
    }

    return [this.helpers.returnJsonArray(returnData)];
  }
}