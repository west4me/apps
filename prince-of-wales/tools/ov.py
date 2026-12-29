import sys,os,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,pyarrow.parquet as pq
th,ty=sys.argv[1:]
p=os.environ.get('HTTPS_PROXY')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p,tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt')) if p else fs.S3FileSystem(anonymous=True,region='us-west-2')
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=s3,format='parquet')
f=pc.field
t=d.to_table(filter=(f('bbox','xmin')<-131.85)&(f('bbox','xmax')>-133.95)&(f('bbox','ymin')<56.45)&(f('bbox','ymax')>54.62))
pq.write_table(t,f'raw/ov_{ty}.parquet');print(ty,t.num_rows)
