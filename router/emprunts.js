const express = require('express')
const router = express.Router()
const db = require('./../services/database')

router

// Route qui permet de voir tous les emprunts d'un utilisateur et de voir s'il est en retard ou non
router.get('/utilisateur/:id_utilisateur', (req, res) => {
  const sql = `
    SELECT 
      e.id_emprunt,
      e.id_utilisateur,
      e.id_livre,
      e.date_emprunt,
      e.date_retour_prevue,
      e.date_retour_effective,
      l.titre,
      l.auteur,
      -- en retard si pas rendu et date_retour_prevue < aujourd'hui
      CASE 
        WHEN e.date_retour_effective IS NULL AND e.date_retour_prevue < CURDATE() THEN 1
        ELSE 0
      END AS en_retard,
      GREATEST(DATEDIFF(CURDATE(), e.date_retour_prevue), 0) AS jours_retard,
      CASE
        WHEN e.date_retour_effective IS NOT NULL THEN 'rendu'
        WHEN e.date_retour_prevue < CURDATE() THEN 'en retard'
        ELSE 'en cours'
      END AS statut_emprunt
    FROM emprunts e
    JOIN livres l ON e.id_livre = l.id
    WHERE e.id_utilisateur = ?
    ORDER BY e.id_emprunt DESC
  `;
  db.query(sql, [req.params.id_utilisateur], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur' });
    res.json(rows);
  });
});

// Route qui permet de récupérer la liste des emprunts en retard d'un utilisateur
router.get('/alertes/:id_utilisateur', (req, res) => {
  const sql = `
    SELECT COUNT(*) AS nb
    FROM emprunts
    WHERE id_utilisateur = ?
      AND date_retour_effective IS NULL
      AND date_retour_prevue < CURDATE()
  `;
  db.query(sql, [req.params.id_utilisateur], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur' });

    const nb = rows[0]?.nb || 0;
    if (nb > 0) {
      return res.json({
        hasAlert: true,
        message: `Vous avez ${nb} emprunt(s) en retard. Merci de retourner le(s) livre(s) au plus vite.`
      });
    }
    res.json({ hasAlert: false, message: null });
  });
});


// Route qui permet à un utilisateur d'emprunter un lmivre disponible
router.post('/', (req, res) => {
  const { id_utilisateur, id_livre, date_retour_prevue } = req.body;

  if (!id_utilisateur || !id_livre) {
    return res.status(400).json({ message: 'id_utilisateur et id_livre sont requis' });
  }

  const now = new Date();
  const maxDate = new Date(now);
  maxDate.setDate(now.getDate() + 30);

  let retourPrevue;
  if (date_retour_prevue) {
    const d = new Date(date_retour_prevue);
    if (isNaN(d.getTime())) {
      return res.status(400).json({ message: 'date_retour_prevue invalide (YYYY-MM-DD)' });
    }
    if (d > maxDate) {
      return res.status(400).json({ message: 'La date de retour prévue ne peut pas dépasser 30 jours' });
    }
    retourPrevue = d;
  } else {
    retourPrevue = maxDate; // 30 jours (CdC)
  }

  // On vérifie la dispo du livre
  db.query('SELECT statut FROM livres WHERE id = ?', [id_livre], (err, result) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur' });
    if (!result.length) return res.status(404).json({ message: 'Livre introuvable' });
    if (result[0].statut === 'emprunté') return res.status(400).json({ message: 'Livre déjà emprunté' });

    // Insertion
    const insertSql = `
      INSERT INTO emprunts (id_utilisateur, id_livre, date_emprunt, date_retour_prevue)
      VALUES (?, ?, CURDATE(), ?)
    `;
    db.query(insertSql, [id_utilisateur, id_livre, retourPrevue], (err2) => {
      if (err2) return res.status(500).json({ message: 'Erreur serveur' });

      // MAJ statut du livre
      db.query('UPDATE livres SET statut="emprunté" WHERE id=?', [id_livre], (err3) => {
        if (err3) console.error(err3);
        res.status(201).json({ message: 'Emprunt enregistré (max 30 jours)' });
      });
    });
  });
});


// Route qui permet de faire le retour du livre
router.patch('/:id/retour', (req, res) => {
  const { id } = req.params;

  // On récupère l'emprunt du livre
  db.query('SELECT id_livre FROM emprunts WHERE id_emprunt = ?', [id], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    if (!result.length) {
      return res.status(404).json({ message: 'Emprunt introuvable' });
    }

    const idLivre = result[0].id_livre;

    // On met à jour la date de retour
    db.query('UPDATE emprunts SET date_retour_effective = CURDATE() WHERE id_emprunt = ?', [id], (err2) => {
      if (err2) {
        console.error(err2);
        return res.status(500).json({ message: 'Erreur serveur' });
      }

      // On remet dispo le livre
      db.query('UPDATE livres SET statut = "disponible" WHERE id = ?', [idLivre], (err3) => {
        if (err3) console.error(err3);
        res.json({ message: 'Livre retourné' });
      });
    });
  });
});

module.exports = router;