using UnityEngine;

namespace PushpaStudio
{
    /// <summary>
    /// Makes any character, villager, home, boat, or lake in the Unity 6 World clickable!
    /// Clicking an object shows what it is and what it is doing right in the scene HUD.
    /// </summary>
    public class WorldEntity : MonoBehaviour
    {
        public string entityId;
        public string displayName;
        public string category;   // "Hero", "Population", "Structure", "Water"
        public string statusText; // e.g. "Strolling by the lake" or "Hero swagger"

        private static WorldEntity _selected;

        private void OnMouseDown()
        {
            _selected = this;
            Debug.Log($"[WorldEntity] Selected: {displayName} ({category}) — {statusText}");
        }

        private void OnGUI()
        {
            if (_selected != this) return;
            GUI.Box(new Rect(18, 18, 300, 108), $"World Inspector — {displayName}");
            GUI.Label(new Rect(30, 44, 276, 22), $"Type: {category}   |   ID: {entityId}");
            GUI.Label(new Rect(30, 68, 276, 22), $"Activity: {statusText}");
            if (GUI.Button(new Rect(30, 94, 110, 22), "Focus Camera") && Camera.main != null)
            {
                Camera.main.transform.LookAt(transform.position + Vector3.up * 1.2f);
            }
            if (GUI.Button(new Rect(150, 94, 80, 22), "Close"))
            {
                _selected = null;
            }
        }
    }
}
