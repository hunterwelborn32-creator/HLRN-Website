"""Fail-closed validation for Hunter Welborn's public showroom snapshot."""
import re
from urllib.parse import urlparse

def validate_snapshot(items, expected):
    if not isinstance(expected,int) or not 0 < expected <= 1000 or len(items)!=expected:
        raise RuntimeError("Incomplete public collection")
    ids=set()
    for p in items:
        ident=p.get("id")
        if not isinstance(ident,str) or not re.fullmatch(r"\d{1,12}",ident) or ident in ids:
            raise RuntimeError("Duplicate or invalid listing ID")
        ids.add(ident)
        if not isinstance(p.get("title"),str) or not p["title"].strip() or len(p["title"])>100 or not isinstance(p.get("vehicle"),str) or not p["vehicle"].strip():
            raise RuntimeError("Invalid listing metadata")
        for key, host, prefix in (("url","www.tradingpaints.com",f"/showroom/view/{ident}/"),("image","showroom-assets.tradingpaints.gg",f"/thumbs/{ident}_")):
            u=urlparse(p.get(key) or "")
            if u.scheme!="https" or u.netloc!=host or not u.path.startswith(prefix):
                raise RuntimeError("Unexpected listing URL")
    return sorted(items,key=lambda p:int(p["id"]),reverse=True)
