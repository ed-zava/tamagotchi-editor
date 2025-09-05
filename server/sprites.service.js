const fs = require('fs').promises;
const path = require('path');

function makeSpriteService({dataDir}) {

    const dataPath = path.join(__dirname, 'sprites.json');



    async function getSprites() {
        try {
            const txt = await fs.readFile(dataPath, 'utf8');
            return JSON.parse(txt);

        } 
        //no file error
        catch(err) {
            if (err.code === 'ENOENT') return { sprites: [] };
            throw err;

        };
    };

    async function saveSprites(newData) {
        if(!newData || Array.isArray(newData.sprites)){
            const e = new Error('Invalid sprite data');
            e.status = 400;
            throw e;
        };
        await fs.writeFile(dataPath, JSON.stringify({ sprites: newData.sprites }, null, 2), 'utf8');
        return ({message: 'Sprites Saved'});



    };
    return {getSprites, saveSprites, dataPath};
};

module.exports = {makeSpriteService};