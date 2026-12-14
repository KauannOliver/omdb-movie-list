import { omdb } from './_omdb.js';
export default (req, res) => omdb(req, res, 'search');
