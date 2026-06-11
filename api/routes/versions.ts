import { Router, type Request, type Response } from 'express';
import fileService from '../services/fileService.js';
import type { ExperimentVersion } from '../../shared/types.js';

const router = Router();
const VERSIONS_DIR = fileService.getPath('versions');

router.get('/:experimentId', async (req: Request, res: Response) => {
  try {
    const { experimentId } = req.params;
    const allVersions = await fileService.listJsonFiles<ExperimentVersion>(VERSIONS_DIR, {
      sortBy: 'createdAt',
      order: 'asc'
    });

    const filtered = allVersions.filter(v => v.experimentId === experimentId);
    res.json({ success: true, data: filtered });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load versions' });
  }
});

router.get('/:experimentId/:versionId', async (req: Request, res: Response) => {
  try {
    const { versionId } = req.params;
    const filePath = fileService.getPath('versions', `${versionId}.json`);
    const version = await fileService.readJsonFile<ExperimentVersion>(filePath);

    if (!version) {
      return res.status(404).json({ success: false, error: 'Version not found' });
    }

    res.json({ success: true, data: version });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to load version' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const version: ExperimentVersion = req.body;
    const filePath = fileService.getPath('versions', `${version.id}.json`);

    if (await fileService.fileExists(filePath)) {
      return res.status(400).json({ success: false, error: 'Version ID already exists' });
    }

    await fileService.writeJsonFile(filePath, version);
    res.json({ success: true, data: version });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create version' });
  }
});

router.delete('/:versionId', async (req: Request, res: Response) => {
  try {
    const { versionId } = req.params;
    const filePath = fileService.getPath('versions', `${versionId}.json`);
    const deleted = await fileService.deleteFile(filePath);

    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Version not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete version' });
  }
});

router.delete('/experiment/:experimentId', async (req: Request, res: Response) => {
  try {
    const { experimentId } = req.params;
    const allVersions = await fileService.listJsonFiles<ExperimentVersion>(VERSIONS_DIR);
    const filtered = allVersions.filter(v => v.experimentId === experimentId);

    for (const version of filtered) {
      const filePath = fileService.getPath('versions', `${version.id}.json`);
      await fileService.deleteFile(filePath);
    }

    res.json({ success: true, deletedCount: filtered.length });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete experiment versions' });
  }
});

export default router;
