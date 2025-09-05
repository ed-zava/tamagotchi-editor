const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const { makeSpritesService } = require('./sprites.service');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const dataPath = path.join(__dirname, 'sprites.json');

//GET sprites
app.get('/api/sprites', (req, res) => {
   fs.readFile(dataPath, 'utf8', (err, data) => {
    if (err) return res.status(500).json({error: 'Failed to read sprites'})
        res.json(JSON.parse(data));
   });

});

//POST sprites
app.post('/api/sprites', (req, res) => {
   const newData = req.body; // Expecting { sprites: [...] }
 
   // Basic validation
   if (!newData || !Array.isArray(newData.sprites)) {
     return res.status(400).json({ error: 'Invalid sprite data' });
   }
 
   fs.writeFile(dataPath, JSON.stringify({ sprites: newData.sprites }, null, 2), 'utf8', (err) => {
     if (err) {
       console.error('Failed to write sprites.json:', err);
       return res.status(500).json({ error: 'Failed to save sprites' });
     }
     res.json({ message: 'Sprites saved successfully' });
   });
 });



app.listen(PORT, () => {console.log(`Sever running on port ${PORT}`)});