import { getPool } from '../server/lib/db.js';

async function main(){
  try{
    const pool = await getPool();
    const [rows] = await pool.query('SELECT COUNT(*)::int as cnt FROM plants');
    console.log('plants_count:', rows[0].cnt);
    const [sample] = await pool.query('SELECT id,name FROM plants LIMIT 5');
    console.log('sample:', sample);
  }catch(e){
    console.error('error querying plants:', e && e.message ? e.message : e);
    process.exit(1);
  }
}

main();
