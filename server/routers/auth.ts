import { Router } from "express";
import passport from '../auth';

const router = Router();

// POST /api/auth/login
router.post('/login', (req, res, next) => {
  passport.authenticate('local', (err: any, user: any, info: any) => {
    if (err) {
      return res.status(500).json({ error: 'Error interno del servidor' });
    }

    if (!user) {
      return res.status(401).json({ error: info.message || 'Credenciales inválidas' });
    }

    req.logIn(user, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Error al iniciar sesión' });
      }

      res.json({
        user: {
          id: user.id,
          username: user.username,
          isAdmin: user.isAdmin
        }
      });
    });
  })(req, res, next);
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Error al cerrar sesión' });
    }
    res.json({ message: 'Sesión cerrada exitosamente' });
  });
});

// GET /api/auth/me - Get current user
router.get('/me', (req, res) => {
  if (req.isAuthenticated()) {
    res.json({
      user: {
        id: (req.user as any).id,
        username: (req.user as any).username,
        isAdmin: (req.user as any).isAdmin
      }
    });
  } else {
    res.status(401).json({ error: 'No autenticado' });
  }
});

export default router;