# Experimental engines

Engines kept here still work when picked by name in the engine picker. Auto never chooses them, and new features land in Godot (`engines/godot-3d-studio`) first.

## unity-3d-studio

The Unity URP renderer, driven in `-batchmode` by `UnityVideoFrameRenderer`.

- **Requirements:** Unity Hub plus a Unity Editor with an active licence. The free Personal licence is enough, but someone has to sign in to Unity Hub once on the machine to activate it.
- **Without an active licence:** the render fails, and the engine shows as "Needs setup".
- **Discovery:** the backend finds this folder by walking up from its binaries. `Render:UnityProjectPath` overrides that, and `Render:UnityPath` points at the editor.
- **Look features:** the combat stage (#71) exists only here. The newer look features (natural acting, cast looks, outdoor places, fight timing) are Godot only.
