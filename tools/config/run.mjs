import {spawnSync} from 'node:child_process'
const {error,status}=spawnSync(process.env.PYTHON||'python',['-B','-X','utf8','tools/config/export.py',...process.argv.slice(2)],{stdio:'inherit',windowsHide:true})
if(error)throw error
process.exitCode=status??1
