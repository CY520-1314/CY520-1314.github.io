p='src/views.js'
s=open(p,encoding='utf-8').read()
# when fetching stats in views, show loader? views.js replaces innerHTML on render. Keep.
print('views has loader?', 'SiteLoader' in s)
