"""Облегчает модель владельца (GLB по 15–30 МБ, миллион треугольников) для сцены: мало треугольников, картинки в webp.
python3 -I game/lib3/oblegchit.py вход.glb game/img/tk/имя.glb 16000 1024   (нужен bpy)"""
import bpy,sys,os
f,out,n,px=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); O=[o for o in bpy.data.objects if o.type=='MESH']
for o in O:
    bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    t=len(o.data.polygons); d=o.modifiers.new('d','DECIMATE'); d.ratio=n/max(1,sum(len(x.data.polygons) for x in O)); d.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d'); print('было',t,'стало',len(o.data.polygons)); bpy.ops.object.shade_smooth()
    for m in o.data.materials:
        N=m.node_tree; b=next(x for x in N.nodes if x.type=='BSDF_PRINCIPLED')
        for l in list(N.links):
            if l.to_node==b and l.to_socket.name in ('Metallic','Roughness'): N.links.remove(l)
        b.inputs['Metallic'].default_value=.05; b.inputs['Roughness'].default_value=.45
for i in bpy.data.images:
    if i.size[0]: i.scale(px,px)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_normals=True); print(os.path.getsize(out)//1024,'КБ')
