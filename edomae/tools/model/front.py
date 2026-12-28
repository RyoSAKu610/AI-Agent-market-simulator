"""2. The figure of a drawing, cut out of its paper: python front.py drawing.png front.png (needs numpy, Pillow, scipy)

White cloth and straw soles on white paper want a look: seven of the eight had the last of the paper and the shadow between
the feet taken away by hand, and two drawings were touched up before body.py (the arrows on Lira's kimono with weave.py,
more pins on Goldjack's jacket)."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
g=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); bg=np.median(np.r_[g[:8].reshape(-1,3),g[:,:8].reshape(-1,3)],0); far=np.abs(g-bg).max(2)>16; lab,_=nd.label(~far); e=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]); m=nd.binary_opening(~np.isin(lab,e[e>0])); lab,k=nd.label(nd.binary_dilation(m,iterations=6)); s=np.array(nd.sum(m,lab,range(1,k+1))); big=sorted([i+1 for i in np.argsort(-s)[:2] if s[i]>.25*s.max()],key=lambda i:nd.center_of_mass(lab==i)[1]); q=m&(lab==big[0]); ys,xs=np.nonzero(q); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
Image.fromarray(np.dstack([g,q*255]).astype(np.uint8)[y0:y1,x0:x1]).save(sys.argv[2]); print('figures',len(big),'front',x1-x0,y1-y0)
