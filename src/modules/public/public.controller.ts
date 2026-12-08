import { Request, Response } from 'express';
import { PublicService } from './public.service';

export class PublicController {
  static async getProvider(req: Request, res: Response) {
    try {
      const slug = String(req.params.slug || '').trim().toLowerCase();
      if (!slug) {
        return res.status(400).json({ ok: false, error: 'Slug invalido' });
      }
      const result = await PublicService.getProvider(slug);
      if (!result.ok) {
        return res.status(result.code).json({ ok: false, error: result.error });
      }
      return res.json({ ok: true, data: result.data });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ ok: false, error: 'Erro ao carregar perfil' });
    }
  }
}
