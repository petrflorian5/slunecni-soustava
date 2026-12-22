import os,subprocess,base64,json,zlib,sys,shutil
os.makedirs("scratch",exist_ok=True)
subprocess.run('node_modules/.bin/esbuild src/main.js --bundle --minify --outfile=scratch/out.js --legal-comments=none',shell=True,check=True)
d={}
for n in sorted(os.listdir('assets')):
 v=open('assets/'+n,'rb').read(); d[n]=base64.b64encode(zlib.compress(v,9)[2:-4]).decode()
h=open('src/base.html').read().replace('/*STYLE*/',open('src/styles.css').read()).replace('/*DATA*/','const PACK='+json.dumps(d)+';').replace('/*CODE*/',open('scratch/out.js').read().replace('</script','<\\/script'))
h=h.replace('0xEEEEEEEE','0x%08x'%len(h.encode()))
p='Slunecni-soustava.html'
open(p,'w').write(h)
print(len(h.encode()))
if len(sys.argv)>1:shutil.copy(p,'versions/'+sys.argv[1]+'.html')
