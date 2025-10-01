const cron = require('node-cron');
const db = require('../services/database');

// Fonctiuon qui permet de voir si l'utilisateur a des emprunts en retard
function checkerRetards() {
  const sql = `
    SELECT e.id_emprunt, u.email, u.prenom, l.titre, e.date_retour_prevue
    FROM emprunts e
    JOIN utilisateurs u ON u.id = e.id_utilisateur
    JOIN livres l ON l.id = e.id_livre
    WHERE e.date_retour_effective IS NULL
      AND e.date_retour_prevue < CURDATE()
  `;
  db.query(sql, [], (err, rows) => {
    if (err) return console.error('Cron erreurs SQL:', err);
    if (!rows.length) return;

    rows.forEach((r) => {
      console.log(`[RAPPEL] ${r.prenom} (${r.email}) — "${r.titre}" en retard depuis le ${r.date_retour_prevue}`);
    });
  });
}

// La tâche s'exécute tous les jours à 8h
cron.schedule('0 8 * * *', checkerRetards);

module.exports = { checkerRetards };
