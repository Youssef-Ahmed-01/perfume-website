from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("shop", "0001_initial")]
    operations = [
        migrations.AddField(model_name="product", name="sort_order",
            field=models.PositiveIntegerField(default=0, help_text="Shop order (featured).")),
        migrations.AlterModelOptions(name="product", options={"ordering": ["sort_order", "name"]}),
    ]
